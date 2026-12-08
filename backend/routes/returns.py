
from flask import Blueprint, request, jsonify
from config.db import get_db_connection
from utils.auth_middleware import admin_required, token_required
from utils.admin_notify import notify_admins

returns_bp = Blueprint("returns", __name__)

FINE_PER_DAY = 10.00


# -----------------------------------------
# ADMIN: RECORD A RESOURCE RETURN
# -----------------------------------------

@returns_bp.route("/<int:loan_id>", methods=["POST"])
@admin_required
def record_return(loan_id):

    data = request.get_json(silent=True) or {}

    resource_condition = data.get("resource_condition", "Good")
    remarks = (data.get("remarks") or "").strip() or None

    allowed_conditions = ["Good", "Damaged", "Lost"]

    if resource_condition not in allowed_conditions:
        return jsonify({
            "message": "Condition must be Good, Damaged or Lost."
        }), 400

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                l.loan_id,
                l.due_date,
                l.loan_status,
                br.borrower_id,
                br.resource_id,
                r.resource_name,
                r.owner_id
            FROM loans l
            JOIN borrow_requests br
                ON l.request_id = br.request_id
            JOIN resources r
                ON br.resource_id = r.resource_id
            WHERE l.loan_id = %s
            FOR UPDATE
        """, (loan_id,))

        loan = cursor.fetchone()

        if not loan:
            connection.rollback()
            return jsonify({"message": "Loan not found."}), 404

        if loan["loan_status"] == "Returned":
            connection.rollback()
            return jsonify({
                "message": "This resource has already been returned."
            }), 409

        cursor.execute("""
            SELECT return_id
            FROM returns
            WHERE loan_id = %s
        """, (loan_id,))

        if cursor.fetchone():
            connection.rollback()
            return jsonify({
                "message": "Return record already exists."
            }), 409

        cursor.execute("""
            INSERT INTO returns
                (loan_id, actual_return_date, resource_condition, remarks)
            VALUES (%s, CURDATE(), %s, %s)
        """, (loan_id, resource_condition, remarks))

        actual_return_date = None

        cursor.execute("""
            SELECT actual_return_date
            FROM returns
            WHERE loan_id = %s
        """, (loan_id,))

        return_record = cursor.fetchone()
        actual_return_date = return_record["actual_return_date"]

        due_date = loan["due_date"]

        late_days = max(
            0,
            (actual_return_date - due_date).days
        )

        fine_amount = round(late_days * FINE_PER_DAY, 2)

        cursor.execute("""
            UPDATE loans
            SET loan_status = 'Returned'
            WHERE loan_id = %s
        """, (loan_id,))

        # Make resource available only if it is in good condition.
        # Damaged or lost resources remain unavailable for admin review.
        if resource_condition == "Good":
            cursor.execute("""
                UPDATE resources
                SET availability_status = 'Available'
                WHERE resource_id = %s
            """, (loan["resource_id"],))
        else:
            cursor.execute("""
                UPDATE resources
                SET availability_status = 'Unavailable'
                WHERE resource_id = %s
            """, (loan["resource_id"],))

        if fine_amount > 0:
            cursor.execute("""
                INSERT INTO fines
                    (loan_id, late_days, fine_amount, payment_status)
                VALUES (%s, %s, %s, 'Pending')
            """, (loan_id, late_days, fine_amount))

            fine_id = cursor.lastrowid

        else:
            fine_id = None

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            loan["borrower_id"],
            (
                f"Your borrowed resource has been returned successfully. "
                f"Loan ID: {loan_id}. "
                + (
                    f"A fine of ₹{fine_amount:.2f} has been generated."
                    if fine_amount > 0
                    else "No late fine is applicable."
                )
            )
        ))

        if loan["owner_id"] != loan["borrower_id"]:
            cursor.execute("""
                INSERT INTO notifications (user_id, message)
                VALUES (%s, %s)
            """, (
                loan["owner_id"],
                f"Your listed item '{loan['resource_name']}' (Loan #{loan_id}) has been returned to the Admin desk in {resource_condition} condition."
            ))

        connection.commit()

        return jsonify({
            "message": "Resource return recorded successfully.",
            "loan_id": loan_id,
            "actual_return_date": actual_return_date.isoformat(),
            "resource_condition": resource_condition,
            "late_days": late_days,
            "fine_amount": fine_amount,
            "fine_id": fine_id
        }), 201

    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# -----------------------------------------
# STUDENT: VIEW OWN RETURNS
# -----------------------------------------

@returns_bp.route("/admin/all", methods=["GET"])
@admin_required
def get_all_returns_for_admin():

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                ret.return_id,
                ret.loan_id,
                ret.actual_return_date,
                ret.resource_condition,
                ret.remarks,
                br.borrower_id,
                u.full_name AS borrower_name,
                owner_u.full_name AS owner_name,
                r.resource_name
            FROM returns ret
            JOIN loans l ON ret.loan_id = l.loan_id
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN users u ON br.borrower_id = u.user_id
            JOIN resources r ON br.resource_id = r.resource_id
            JOIN users owner_u ON r.owner_id = owner_u.user_id
            ORDER BY ret.return_id DESC
        """)

        returns = cursor.fetchall()

        return jsonify({
            "total": len(returns),
            "returns": returns
        }), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()



# -----------------------------------------
# STUDENT: VIEW OWN RETURNS
# -----------------------------------------

@returns_bp.route("/my", methods=["GET"])
@token_required
def get_my_returns():

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        from flask import request

        user_id = request.user["user_id"]

        cursor.execute("""
            SELECT
                ret.return_id,
                ret.loan_id,
                ret.actual_return_date,
                ret.resource_condition,
                ret.remarks,
                r.resource_name
            FROM returns ret
            JOIN loans l ON ret.loan_id = l.loan_id
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN resources r ON br.resource_id = r.resource_id
            WHERE br.borrower_id = %s
            ORDER BY ret.return_id DESC
        """, (user_id,))

        returns = cursor.fetchall()

        return jsonify({
            "total": len(returns),
            "returns": returns
        }), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()



        
# -----------------------------------------
# STUDENT: REQUEST EARLY RETURN
# -----------------------------------------

@returns_bp.route("/request/<int:loan_id>", methods=["POST"])
@token_required
def request_early_return(loan_id):

    user_id = request.user["user_id"]
    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        # Lock the loan while checking for an existing request.
        cursor.execute("""
            SELECT
                l.loan_id,
                l.loan_status,
                br.borrower_id
            FROM loans l
            JOIN borrow_requests br ON l.request_id = br.request_id
            WHERE l.loan_id = %s
              AND br.borrower_id = %s
            FOR UPDATE
        """, (loan_id, user_id))

        loan = cursor.fetchone()

        if not loan:
            connection.rollback()
            return jsonify({"message": "Loan not found for your account."}), 404

        if loan["loan_status"] == "Returned":
            connection.rollback()
            return jsonify({"message": "This resource has already been returned."}), 409

        if loan["loan_status"] not in ["Active", "Overdue"]:
            connection.rollback()
            return jsonify({"message": "This loan cannot be returned."}), 400

        cursor.execute("""
            SELECT return_request_id
            FROM return_requests
            WHERE loan_id = %s
              AND request_status = 'Pending'
        """, (loan_id,))

        if cursor.fetchone():
            connection.rollback()
            return jsonify({"message": "A return request is already pending."}), 409

        cursor.execute("""
            INSERT INTO return_requests (loan_id, student_id)
            VALUES (%s, %s)
        """, (loan_id, user_id))

        request_id = cursor.lastrowid

        cursor.execute("""
            SELECT u.full_name, r.resource_name
            FROM loans l
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN resources r ON br.resource_id = r.resource_id
            JOIN users u ON u.user_id = %s
            WHERE l.loan_id = %s
        """, (user_id, loan_id))
        info = cursor.fetchone() or {}
        notify_admins(
            cursor,
            f"Early return request #{request_id} submitted by {info.get('full_name') or 'Student'} for '{info.get('resource_name') or 'Resource'}' (Loan #{loan_id}).",
        )

        connection.commit()

        return jsonify({
            "message": "Early return request submitted successfully.",
            "return_request_id": request_id
        }), 201

    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# -----------------------------------------
# STUDENT: VIEW OWN RETURN REQUESTS
# -----------------------------------------

@returns_bp.route("/requests/my", methods=["GET"])
@token_required
def get_my_return_requests():

    user_id = request.user["user_id"]
    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                rr.return_request_id,
                rr.loan_id,
                rr.request_date,
                rr.request_status,
                rr.admin_remarks,
                rr.processed_at,
                r.resource_name
            FROM return_requests rr
            JOIN loans l ON rr.loan_id = l.loan_id
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN resources r ON br.resource_id = r.resource_id
            WHERE rr.student_id = %s
            ORDER BY rr.return_request_id DESC
        """, (user_id,))

        requests = cursor.fetchall()

        return jsonify({
            "total": len(requests),
            "requests": requests
        }), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# -----------------------------------------
# ADMIN: VIEW ALL RETURN REQUESTS
# -----------------------------------------

@returns_bp.route("/requests/admin/all", methods=["GET"])
@admin_required
def get_all_return_requests():

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                rr.return_request_id,
                rr.loan_id,
                rr.student_id,
                rr.request_date,
                rr.request_status,
                rr.admin_remarks,
                rr.processed_at,
                l.due_date,
                l.loan_status,
                r.resource_name,
                u.full_name AS student_name,
                u.email AS student_email
            FROM return_requests rr
            JOIN loans l ON rr.loan_id = l.loan_id
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN resources r ON br.resource_id = r.resource_id
            JOIN users u ON rr.student_id = u.user_id
            ORDER BY
                CASE WHEN rr.request_status = 'Pending' THEN 0 ELSE 1 END,
                rr.request_date DESC
        """)

        requests = cursor.fetchall()

        return jsonify({
            "total": len(requests),
            "requests": requests
        }), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# -----------------------------------------
# ADMIN: APPROVE RETURN REQUEST
# -----------------------------------------

@returns_bp.route("/requests/<int:return_request_id>/approve", methods=["PUT"])
@admin_required
def approve_return_request(return_request_id):

    data = request.get_json(silent=True) or {}
    resource_condition = data.get("resource_condition", "Good")
    remarks = (data.get("remarks") or "").strip() or None

    if resource_condition not in ["Good", "Damaged", "Lost"]:
        return jsonify({
            "message": "Condition must be Good, Damaged or Lost."
        }), 400

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                rr.return_request_id,
                rr.loan_id,
                rr.student_id,
                rr.request_date,
                rr.request_status,
                l.due_date,
                l.loan_status,
                br.resource_id,
                br.borrower_id,
                r.resource_name,
                r.owner_id
            FROM return_requests rr
            JOIN loans l ON rr.loan_id = l.loan_id
            JOIN borrow_requests br ON l.request_id = br.request_id
            JOIN resources r ON br.resource_id = r.resource_id
            WHERE rr.return_request_id = %s
            FOR UPDATE
        """, (return_request_id,))

        item = cursor.fetchone()

        if not item:
            connection.rollback()
            return jsonify({"message": "Return request not found."}), 404

        if item["request_status"] != "Pending":
            connection.rollback()
            return jsonify({"message": "This request has already been processed."}), 409

        if item["loan_status"] == "Returned":
            connection.rollback()
            return jsonify({"message": "This loan has already been returned."}), 409

        cursor.execute("""
            SELECT return_id
            FROM returns
            WHERE loan_id = %s
        """, (item["loan_id"],))

        if cursor.fetchone():
            connection.rollback()
            return jsonify({"message": "A return record already exists."}), 409

        # Record the physical return confirmed by the admin.
        cursor.execute("""
            INSERT INTO returns
                (loan_id, actual_return_date, resource_condition, remarks)
            VALUES (%s, CURDATE(), %s, %s)
        """, (item["loan_id"], resource_condition, remarks))

        cursor.execute("""
            SELECT actual_return_date
            FROM returns
            WHERE loan_id = %s
        """, (item["loan_id"],))

        actual_return_date = cursor.fetchone()["actual_return_date"]

        late_days = max(
            0,
            (actual_return_date - item["due_date"]).days
        )
        fine_amount = round(late_days * FINE_PER_DAY, 2)
        fine_id = None

        cursor.execute("""
            UPDATE loans
            SET loan_status = 'Returned'
            WHERE loan_id = %s
        """, (item["loan_id"],))

        new_availability = (
            "Available" if resource_condition == "Good"
            else "Unavailable"
        )

        cursor.execute("""
            UPDATE resources
            SET availability_status = %s
            WHERE resource_id = %s
        """, (new_availability, item["resource_id"]))

        if fine_amount > 0:
            cursor.execute("""
                INSERT INTO fines
                    (loan_id, late_days, fine_amount, payment_status)
                VALUES (%s, %s, %s, 'Pending')
            """, (item["loan_id"], late_days, fine_amount))

            fine_id = cursor.lastrowid

        cursor.execute("""
            UPDATE return_requests
            SET request_status = 'Approved',
                admin_remarks = %s,
                processed_at = CURRENT_TIMESTAMP
            WHERE return_request_id = %s
        """, (remarks, return_request_id))

        message = (
            f"Your early return request for Loan #{item['loan_id']} "
            f"has been approved. "
        )

        if fine_amount > 0:
            message += f"A late fine of ₹{fine_amount:.2f} has been generated."
        else:
            message += "No late fine is applicable."

        if resource_condition != "Good":
            message += (
                " The resource is marked Unavailable because it needs review."
            )

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (item["student_id"], message))

        if item["owner_id"] != item["borrower_id"]:
            cursor.execute("""
                INSERT INTO notifications (user_id, message)
                VALUES (%s, %s)
            """, (
                item["owner_id"],
                f"Your listed item '{item['resource_name']}' (Loan #{item['loan_id']}) has been returned to the Admin desk in {resource_condition} condition."
            ))

        connection.commit()

        return jsonify({
            "message": "Return request approved and return recorded.",
            "loan_id": item["loan_id"],
            "resource_condition": resource_condition,
            "actual_return_date": actual_return_date.isoformat(),
            "late_days": late_days,
            "fine_amount": fine_amount,
            "fine_id": fine_id
        }), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# -----------------------------------------
# ADMIN: REJECT RETURN REQUEST
# -----------------------------------------

@returns_bp.route("/requests/<int:return_request_id>/reject", methods=["PUT"])
@admin_required
def reject_return_request(return_request_id):

    data = request.get_json(silent=True) or {}
    remarks = (data.get("remarks") or "").strip() or None

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT return_request_id, loan_id, student_id, request_status
            FROM return_requests
            WHERE return_request_id = %s
            FOR UPDATE
        """, (return_request_id,))

        item = cursor.fetchone()

        if not item:
            connection.rollback()
            return jsonify({"message": "Return request not found."}), 404

        if item["request_status"] != "Pending":
            connection.rollback()
            return jsonify({"message": "This request has already been processed."}), 409

        cursor.execute("""
            UPDATE return_requests
            SET request_status = 'Rejected',
                admin_remarks = %s,
                processed_at = CURRENT_TIMESTAMP
            WHERE return_request_id = %s
        """, (remarks, return_request_id))

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            item["student_id"],
            f"Your early return request for Loan #{item['loan_id']} was rejected."
            + (f" Admin remarks: {remarks}" if remarks else "")
        ))

        connection.commit()

        return jsonify({
            "message": "Return request rejected successfully."
        }), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


