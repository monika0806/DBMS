import os
import uuid
import jwt
from flask import Blueprint, request, jsonify
from config.db import get_db_connection
from utils.auth_middleware import token_required, admin_required
from utils.admin_notify import notify_admins

resources_bp = Blueprint("resources", __name__)

ALLOWED_CONDITIONS = ("New", "Good", "Fair")
ALLOWED_AVAILABILITY = ("Available", "Borrowed", "Unavailable")
ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
UPLOADS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "uploads"
)


def _get_optional_user():
    """Decode Bearer JWT if present and valid; return payload dict or None."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        return None
    secret = os.getenv("JWT_SECRET")
    if not secret:
        return None
    try:
        return jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        return None


def _anonymize_public_resource(row, current_user_id=None):
    """Strip owner identity from a resource row before returning to borrowers."""
    owner_id = row.pop("owner_id", None)
    row.pop("owner_name", None)
    row.pop("owner_email", None)
    row["is_own_item"] = bool(current_user_id is not None and owner_id == current_user_id)
    row["managed_by"] = "ShareSpace Admin"
    return row


def _parse_non_negative_number(value, field_name):
    """Parse a non-negative float/decimal value or raise ValueError."""
    if value is None or value == "":
        return 0.0
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field_name} must be a valid number")
    if parsed < 0:
        raise ValueError(f"{field_name} cannot be negative")
    return round(parsed, 2)


# ---------------- CATEGORIES ----------------

@resources_bp.route("/categories", methods=["GET"])
def get_categories():
    """Return all resource categories for listing and filtering."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT category_id, category_name, description FROM categories ORDER BY category_id ASC"
        )
        categories = cursor.fetchall()
        return jsonify({"categories": categories}), 200
    finally:
        cursor.close()
        connection.close()


# ---------------- UPLOAD RESOURCE IMAGE ----------------

@resources_bp.route("/upload-image", methods=["POST"])
@token_required
def upload_resource_image():
    """Save an uploaded resource image into backend/uploads and return its path."""
    if "image" not in request.files:
        return jsonify({"message": "No image file provided"}), 400

    file = request.files["image"]
    if not file or not file.filename:
        return jsonify({"message": "Please select an image file"}), 400

    _, ext = os.path.splitext(file.filename.lower())
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        return jsonify({
            "message": "Unsupported image type. Use PNG, JPG, JPEG, WEBP, or GIF."
        }), 400

    os.makedirs(UPLOADS_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    file.save(os.path.join(UPLOADS_DIR, filename))

    return jsonify({
        "message": "Image uploaded successfully",
        "image_url": f"uploads/{filename}"
    }), 201


# ---------------- VIEW ALL AVAILABLE APPROVED RESOURCES (ANONYMIZED) ----------------

@resources_bp.route("/", methods=["GET"])
def get_resources():
    """Return approved available resources with owner identity strictly hidden."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    current_user = _get_optional_user()
    current_user_id = current_user.get("user_id") if current_user else None

    cursor = connection.cursor(dictionary=True)
    try:
        query = """
            SELECT
                r.resource_id,
                r.owner_id,
                r.category_id,
                r.resource_name,
                r.description,
                r.condition_status,
                r.rental_price,
                r.market_value,
                r.resource_image,
                r.availability_status,
                r.approval_status,
                r.created_at,
                c.category_name
            FROM resources r
            JOIN categories c ON r.category_id = c.category_id
            WHERE r.availability_status = 'Available'
              AND r.approval_status = 'Approved'
            ORDER BY r.created_at DESC
        """
        cursor.execute(query)
        rows = cursor.fetchall()
        resources = [_anonymize_public_resource(row, current_user_id) for row in rows]
        return jsonify(resources), 200
    finally:
        cursor.close()
        connection.close()


# ---------------- VIEW RESOURCE BY ID (ANONYMIZED FOR NON-ADMINS) ----------------

@resources_bp.route("/<int:resource_id>", methods=["GET"])
def get_resource(resource_id):
    """Return a single resource without exposing owner identity to non-admins."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    current_user = _get_optional_user()
    current_user_id = current_user.get("user_id") if current_user else None
    is_admin = bool(current_user and current_user.get("role") == "admin")

    cursor = connection.cursor(dictionary=True)
    try:
        query = """
            SELECT
                r.resource_id,
                r.owner_id,
                r.category_id,
                r.resource_name,
                r.description,
                r.condition_status,
                r.rental_price,
                r.market_value,
                r.resource_image,
                r.availability_status,
                r.approval_status,
                r.created_at,
                c.category_name
            FROM resources r
            JOIN categories c ON r.category_id = c.category_id
            WHERE r.resource_id = %s
        """
        cursor.execute(query, (resource_id,))
        resource = cursor.fetchone()

        if not resource:
            return jsonify({"message": "Resource not found"}), 404

        is_owner = current_user_id is not None and resource["owner_id"] == current_user_id
        if resource["approval_status"] != "Approved" and not is_admin and not is_owner:
            return jsonify({"message": "Resource not found"}), 404

        return jsonify(_anonymize_public_resource(resource, current_user_id)), 200
    finally:
        cursor.close()
        connection.close()


# ---------------- USER: VIEW MY LISTED ITEMS (ANONYMOUS BORROWER) ----------------

@resources_bp.route("/my-listings", methods=["GET"])
@token_required
def get_my_listings():
    """Return items listed by the logged-in user without revealing borrower identities."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        user_id = request.user["user_id"]
        cursor.execute("""
            SELECT
                r.resource_id,
                r.category_id,
                r.resource_name,
                r.description,
                r.condition_status,
                r.rental_price,
                r.market_value,
                r.resource_image,
                r.availability_status,
                r.approval_status,
                r.admin_remarks,
                r.created_at,
                c.category_name,
                (
                    SELECT COUNT(*)
                    FROM loans l
                    JOIN borrow_requests br ON l.request_id = br.request_id
                    WHERE br.resource_id = r.resource_id
                ) AS total_rentals,
                (
                    SELECT COUNT(*)
                    FROM loans l
                    JOIN borrow_requests br ON l.request_id = br.request_id
                    WHERE br.resource_id = r.resource_id
                      AND l.loan_status = 'Returned'
                ) AS completed_rentals,
                (
                    SELECT l.loan_status
                    FROM loans l
                    JOIN borrow_requests br ON l.request_id = br.request_id
                    WHERE br.resource_id = r.resource_id
                      AND l.loan_status IN ('Active', 'Overdue')
                    ORDER BY l.loan_id DESC
                    LIMIT 1
                ) AS active_loan_status,
                (
                    SELECT l.due_date
                    FROM loans l
                    JOIN borrow_requests br ON l.request_id = br.request_id
                    WHERE br.resource_id = r.resource_id
                      AND l.loan_status IN ('Active', 'Overdue')
                    ORDER BY l.loan_id DESC
                    LIMIT 1
                ) AS active_due_date
            FROM resources r
            JOIN categories c ON r.category_id = c.category_id
            WHERE r.owner_id = %s
            ORDER BY r.created_at DESC, r.resource_id DESC
        """, (user_id,))
        listings = cursor.fetchall()
        return jsonify({
            "total": len(listings),
            "listings": listings
        }), 200
    except Exception as e:
        print("My listings error:", e)
        return jsonify({"message": "Unable to fetch your listed items"}), 500
    finally:
        cursor.close()
        connection.close()


# ---------------- ADMIN: VIEW ALL RESOURCES ----------------

@resources_bp.route("/admin/all", methods=["GET"])
@admin_required
def get_all_resources():
    """Return all resources with owner details so admin can mediate listings."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        query = """
            SELECT
                r.*,
                u.full_name AS owner_name,
                u.email AS owner_email,
                u.role AS owner_role,
                c.category_name
            FROM resources r
            LEFT JOIN users u ON r.owner_id = u.user_id
            LEFT JOIN categories c ON r.category_id = c.category_id
            ORDER BY
                CASE WHEN r.approval_status = 'Pending' THEN 0 ELSE 1 END,
                r.created_at DESC,
                r.resource_id DESC
        """
        cursor.execute(query)
        resources = cursor.fetchall()
        return jsonify({
            "message": "Resources fetched successfully",
            "total": len(resources),
            "resources": resources
        }), 200
    except Exception as e:
        print("Admin resources error:", e)
        return jsonify({"message": "Unable to fetch resources"}), 500
    finally:
        cursor.close()
        connection.close()


# ---------------- ADD RESOURCE (USER SUBMITS FOR ADMIN APPROVAL) ----------------

@resources_bp.route("/", methods=["POST"])
@token_required
def add_resource():
    """Create a new resource listing; student listings require admin approval."""
    data = request.get_json(silent=True) or {}

    resource_name = (data.get("resource_name") or "").strip()
    category_id = data.get("category_id")
    description = (data.get("description") or "").strip() or None
    condition_status = data.get("condition_status", "Good")
    resource_image = (data.get("resource_image") or "").strip() or None

    if not resource_name or not category_id:
        return jsonify({"message": "Resource name and category are required"}), 400

    if len(resource_name) > 150:
        return jsonify({"message": "Resource name must be 150 characters or fewer"}), 400

    if condition_status not in ALLOWED_CONDITIONS:
        return jsonify({"message": "Condition must be New, Good, or Fair"}), 400

    try:
        category_id = int(category_id)
        rental_price = _parse_non_negative_number(data.get("rental_price"), "Rental price")
        market_value = _parse_non_negative_number(data.get("market_value"), "Estimated market value")
    except (ValueError, TypeError) as exc:
        return jsonify({"message": str(exc)}), 400

    is_admin = request.user.get("role") == "admin"
    approval_status = "Approved" if is_admin else "Pending"
    availability_status = "Available" if is_admin else "Unavailable"

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT category_id FROM categories WHERE category_id = %s",
            (category_id,)
        )
        if not cursor.fetchone():
            return jsonify({"message": "Selected category does not exist"}), 400

        query = """
            INSERT INTO resources
            (
                owner_id,
                category_id,
                resource_name,
                description,
                condition_status,
                rental_price,
                market_value,
                resource_image,
                availability_status,
                approval_status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (
            request.user["user_id"],
            category_id,
            resource_name,
            description,
            condition_status,
            rental_price,
            market_value,
            resource_image,
            availability_status,
            approval_status,
        ))
        resource_id = cursor.lastrowid
        if not is_admin:
            cursor.execute(
                "SELECT full_name FROM users WHERE user_id = %s",
                (request.user["user_id"],),
            )
            owner_row = cursor.fetchone()
            owner_name = owner_row["full_name"] if owner_row else f"User #{request.user['user_id']}"
            notify_admins(
                cursor,
                f"New item listing #{resource_id} '{resource_name}' (₹{rental_price:.2f}/day) submitted by {owner_name} for admin approval.",
            )
        connection.commit()

        message = (
            "Resource added and published successfully."
            if is_admin
            else "Item submitted for admin approval. It will be visible for rent once approved."
        )
        return jsonify({
            "message": message,
            "resource_id": resource_id,
            "approval_status": approval_status,
            "availability_status": availability_status
        }), 201
    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 400
    finally:
        cursor.close()
        connection.close()


# ---------------- ADMIN: APPROVE OR REJECT USER LISTING ----------------

@resources_bp.route("/admin/<int:resource_id>/approve", methods=["PUT"])
@admin_required
def approve_resource_listing(resource_id):
    """Approve a user-listed item so it becomes available for anonymous rental."""
    data = request.get_json(silent=True) or {}
    admin_remarks = (data.get("admin_remarks") or "").strip() or None

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        connection.start_transaction()
        cursor.execute(
            "SELECT * FROM resources WHERE resource_id = %s FOR UPDATE",
            (resource_id,)
        )
        resource = cursor.fetchone()
        if not resource:
            connection.rollback()
            return jsonify({"message": "Resource not found"}), 404

        new_availability = (
            "Borrowed"
            if resource["availability_status"] == "Borrowed"
            else "Available"
        )

        cursor.execute("""
            UPDATE resources
            SET approval_status = 'Approved',
                availability_status = %s,
                admin_remarks = %s
            WHERE resource_id = %s
        """, (new_availability, admin_remarks, resource_id))

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            resource["owner_id"],
            f"Your listed item '{resource['resource_name']}' has been approved by the Admin and is now available for rent."
            + (f" Remarks: {admin_remarks}" if admin_remarks else "")
        ))

        connection.commit()
        return jsonify({
            "message": "Item listing approved and published for rent.",
            "resource_id": resource_id,
            "approval_status": "Approved",
            "availability_status": new_availability
        }), 200
    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500
    finally:
        cursor.close()
        connection.close()


@resources_bp.route("/admin/<int:resource_id>/reject", methods=["PUT"])
@admin_required
def reject_resource_listing(resource_id):
    """Reject a user-listed item so it cannot be rented out."""
    data = request.get_json(silent=True) or {}
    admin_remarks = (data.get("admin_remarks") or "").strip() or None

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        connection.start_transaction()
        cursor.execute(
            "SELECT * FROM resources WHERE resource_id = %s FOR UPDATE",
            (resource_id,)
        )
        resource = cursor.fetchone()
        if not resource:
            connection.rollback()
            return jsonify({"message": "Resource not found"}), 404

        if resource["availability_status"] == "Borrowed":
            connection.rollback()
            return jsonify({
                "message": "Cannot reject a resource that is currently borrowed."
            }), 409

        cursor.execute("""
            UPDATE resources
            SET approval_status = 'Rejected',
                availability_status = 'Unavailable',
                admin_remarks = %s
            WHERE resource_id = %s
        """, (admin_remarks, resource_id))

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            resource["owner_id"],
            f"Your listed item '{resource['resource_name']}' was not approved for rent."
            + (f" Admin remarks: {admin_remarks}" if admin_remarks else "")
        ))

        connection.commit()
        return jsonify({
            "message": "Item listing rejected.",
            "resource_id": resource_id,
            "approval_status": "Rejected",
            "availability_status": "Unavailable"
        }), 200
    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500
    finally:
        cursor.close()
        connection.close()


# ---------------- UPDATE RESOURCE ----------------

@resources_bp.route("/<int:resource_id>", methods=["PUT"])
@token_required
def update_resource(resource_id):
    """Update a resource. Student edits to item details require admin re-approval."""
    data = request.get_json(silent=True) or {}

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT * FROM resources WHERE resource_id = %s",
            (resource_id,)
        )
        resource = cursor.fetchone()

        if not resource:
            return jsonify({"message": "Resource not found"}), 404

        is_admin = request.user["role"] == "admin"
        if not is_admin and resource["owner_id"] != request.user["user_id"]:
            return jsonify({"message": "Access denied"}), 403

        if not is_admin and resource["availability_status"] == "Borrowed":
            return jsonify({
                "message": "Cannot modify an item while it is currently rented out."
            }), 409

        updates = []
        values = []
        details_changed = False

        if "resource_name" in data:
            name = (data.get("resource_name") or "").strip()
            if not name or len(name) > 150:
                return jsonify({"message": "Valid resource name (1-150 chars) is required"}), 400
            updates.append("resource_name = %s")
            values.append(name)
            details_changed = True

        if "description" in data:
            updates.append("description = %s")
            values.append((data.get("description") or "").strip() or None)
            details_changed = True

        if "category_id" in data:
            try:
                cat_id = int(data["category_id"])
            except (TypeError, ValueError):
                return jsonify({"message": "Invalid category ID"}), 400
            cursor.execute("SELECT category_id FROM categories WHERE category_id = %s", (cat_id,))
            if not cursor.fetchone():
                return jsonify({"message": "Selected category does not exist"}), 400
            updates.append("category_id = %s")
            values.append(cat_id)
            details_changed = True

        if "condition_status" in data:
            cond = data["condition_status"]
            if cond not in ALLOWED_CONDITIONS:
                return jsonify({"message": "Condition must be New, Good, or Fair"}), 400
            updates.append("condition_status = %s")
            values.append(cond)
            details_changed = True

        if "rental_price" in data:
            try:
                price = _parse_non_negative_number(data["rental_price"], "Rental price")
            except ValueError as exc:
                return jsonify({"message": str(exc)}), 400
            updates.append("rental_price = %s")
            values.append(price)
            details_changed = True

        if "market_value" in data:
            try:
                mval = _parse_non_negative_number(data["market_value"], "Estimated market value")
            except ValueError as exc:
                return jsonify({"message": str(exc)}), 400
            updates.append("market_value = %s")
            values.append(mval)
            details_changed = True

        if "resource_image" in data:
            updates.append("resource_image = %s")
            values.append((data.get("resource_image") or "").strip() or None)
            details_changed = True

        # Handle availability_status updates carefully
        if "availability_status" in data:
            requested_status = data["availability_status"]
            if requested_status not in ALLOWED_AVAILABILITY:
                return jsonify({"message": "Invalid availability status"}), 400
            if not is_admin:
                if requested_status == "Borrowed":
                    return jsonify({"message": "Only admin can set status to Borrowed"}), 403
                if requested_status == "Available" and (
                    resource["approval_status"] != "Approved" or details_changed
                ):
                    return jsonify({
                        "message": "Item must be approved by Admin before becoming Available"
                    }), 409
            updates.append("availability_status = %s")
            values.append(requested_status)

        # Student edits to item details reset approval to Pending so Admin reviews changes
        if not is_admin and details_changed:
            updates.append("approval_status = 'Pending'")
            updates.append("admin_remarks = NULL")
            if "availability_status" not in data:
                updates.append("availability_status = 'Unavailable'")

        if not updates:
            return jsonify({"message": "No fields provided"}), 400

        values.append(resource_id)
        query = f"""
            UPDATE resources
            SET {', '.join(updates)}
            WHERE resource_id = %s
        """
        cursor.execute(query, tuple(values))
        if not is_admin and details_changed:
            cursor.execute(
                "SELECT full_name FROM users WHERE user_id = %s",
                (request.user["user_id"],),
            )
            owner_row = cursor.fetchone()
            owner_name = owner_row["full_name"] if owner_row else f"User #{request.user['user_id']}"
            notify_admins(
                cursor,
                f"Updated item listing #{resource_id} '{data.get('resource_name') or resource['resource_name']}' re-submitted by {owner_name} for admin approval.",
            )
        connection.commit()

        msg = (
            "Item updated and re-submitted for admin approval."
            if (not is_admin and details_changed)
            else "Resource updated successfully"
        )
        return jsonify({"message": msg}), 200
    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 400
    finally:
        cursor.close()
        connection.close()


# ---------------- DELETE RESOURCE ----------------

@resources_bp.route("/<int:resource_id>", methods=["DELETE"])
@token_required
def delete_resource(resource_id):
    """Delete a resource if it has no borrowing history and is not borrowed."""
    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT * FROM resources WHERE resource_id = %s",
            (resource_id,)
        )
        resource = cursor.fetchone()

        if not resource:
            return jsonify({"message": "Resource not found"}), 404

        if (
            request.user["role"] != "admin"
            and resource["owner_id"] != request.user["user_id"]
        ):
            return jsonify({"message": "Access denied"}), 403

        if resource["availability_status"] == "Borrowed":
            return jsonify({
                "message": "Cannot delete an item while it is currently rented out."
            }), 409

        cursor.execute(
            "SELECT request_id FROM borrow_requests WHERE resource_id = %s LIMIT 1",
            (resource_id,)
        )
        if cursor.fetchone():
            return jsonify({
                "message": "This item has borrowing history and cannot be deleted. You can mark it Unavailable instead."
            }), 409

        cursor.execute(
            "DELETE FROM resources WHERE resource_id = %s",
            (resource_id,)
        )
        connection.commit()
        return jsonify({"message": "Resource deleted successfully"}), 200
    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 400
    finally:
        cursor.close()
        connection.close()
