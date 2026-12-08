from flask import Blueprint, request, jsonify
from config.db import get_db_connection
from utils.auth_middleware import token_required, admin_required
from utils.admin_notify import notify_admins

import datetime
from datetime import date

borrow_bp = Blueprint("borrow", __name__)


# -------------------------------------------------
# 1. STUDENT: SUBMIT BORROW REQUEST
# -------------------------------------------------

@borrow_bp.route("/requests", methods=["POST"])
@token_required
def create_borrow_request():

    data = request.get_json(silent=True) or {}

    resource_id = data.get("resource_id")
    start_date = data.get("start_date")
    end_date = data.get("end_date")
    pay_now = bool(data.get("pay_now", False))
    payment_method = (data.get("payment_method") or "").strip() or None

    if not all([resource_id, start_date, end_date]):
        return jsonify({
            "message": "Resource ID, start date and end date are required"
        }), 400

    if request.user.get("role") != "student":
        return jsonify({
            "message": "Only students can submit borrow requests"
        }), 403

    try:
        resource_id = int(resource_id)
        start = date.fromisoformat(start_date)
        end = date.fromisoformat(end_date)

    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid resource ID or date format. Use YYYY-MM-DD."
        }), 400

    if start < date.today():
        return jsonify({
            "message": "Start date cannot be in the past"
        }), 400

    if end < start:
        return jsonify({
            "message": "End date cannot be before start date"
        }), 400

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        connection.start_transaction()

        # Lock resource to prevent simultaneous conflicting operations
        cursor.execute("""
            SELECT *
            FROM resources
            WHERE resource_id = %s
            FOR UPDATE
        """, (resource_id,))

        resource = cursor.fetchone()

        if not resource:
            connection.rollback()
            return jsonify({"message": "Resource not found"}), 404

        if resource["owner_id"] == request.user["user_id"]:
            connection.rollback()
            return jsonify({
                "message": "You cannot borrow your own resource"
            }), 400

        if resource["approval_status"] != "Approved" or resource["availability_status"] != "Available":
            connection.rollback()
            return jsonify({
                "message": "This resource is currently unavailable"
            }), 409

        # Check existing pending or approved request from same student
        cursor.execute("""
            SELECT request_id
            FROM borrow_requests
            WHERE resource_id = %s
              AND borrower_id = %s
              AND request_status IN ('Pending', 'Approved')
        """, (
            resource_id,
            request.user["user_id"]
        ))

        existing_request = cursor.fetchone()

        if existing_request:
            connection.rollback()
            return jsonify({
                "message": "You already have a pending or approved request for this resource"
            }), 409

        # Check for overlapping active loans
        cursor.execute("""
            SELECT l.loan_id
            FROM loans l
            JOIN borrow_requests br
                ON l.request_id = br.request_id
            WHERE br.resource_id = %s
              AND l.loan_status IN ('Active', 'Overdue')
              AND br.start_date <= %s
              AND br.end_date >= %s
        """, (
            resource_id,
            end,
            start
        ))

        conflicting_loan = cursor.fetchone()

        if conflicting_loan:
            connection.rollback()
            return jsonify({
                "message": "Resource is already booked for the selected dates"
            }), 409

        rental_days = (end - start).days + 1
        daily_price = round(float(resource["rental_price"] or 0), 2)
        total_rental_amount = round(rental_days * daily_price, 2)

        if total_rental_amount == 0:
            payment_status = "Paid"
            payment_method = payment_method or "Free"
        elif pay_now:
            if not payment_method:
                connection.rollback()
                return jsonify({
                    "message": "Please select a payment method to pay now"
                }), 400
            payment_status = "Pending"
        else:
            payment_status = "Unpaid"
            payment_method = None

        cursor.execute("""
            INSERT INTO borrow_requests
            (
                resource_id,
                borrower_id,
                start_date,
                end_date,
                rental_days,
                daily_price,
                total_rental_amount,
                request_status,
                payment_status,
                payment_method,
                paid_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'Pending', %s, %s, %s)
        """, (
            resource_id,
            request.user["user_id"],
            start,
            end,
            rental_days,
            daily_price,
            total_rental_amount,
            payment_status,
            payment_method,
            datetime.datetime.now() if payment_status != "Unpaid" else None,
        ))

        request_id = cursor.lastrowid
        bill_number = f"SS-BILL-{request_id:05d}"

        cursor.execute(
            "UPDATE borrow_requests SET bill_number = %s WHERE request_id = %s",
            (bill_number, request_id),
        )

        cursor.execute(
            "SELECT full_name FROM users WHERE user_id = %s",
            (request.user["user_id"],),
        )
        borrower_row = cursor.fetchone()
        borrower_name = borrower_row["full_name"] if borrower_row else f"User #{request.user['user_id']}"

        if payment_status == "Pending":
            notify_admins(
                cursor,
                f"New borrow request #{request_id} & rental payment submitted by {borrower_name} for '{resource['resource_name']}' ({rental_days} day(s), ₹{total_rental_amount:.2f} via {payment_method}, Bill {bill_number}). Needs payment & request approval.",
            )
        else:
            notify_admins(
                cursor,
                f"New borrow request #{request_id} submitted by {borrower_name} for '{resource['resource_name']}' ({rental_days} day(s), ₹{total_rental_amount:.2f}, Payment: {payment_status}, Bill {bill_number}).",
            )

        connection.commit()

        return jsonify({
            "message": (
                "Borrow request submitted and rental payment recorded (pending admin confirmation)."
                if payment_status == "Pending"
                else "Borrow request submitted successfully"
            ),
            "request_id": request_id,
            "status": "Pending",
            "rental_days": rental_days,
            "daily_price": daily_price,
            "total_rental_amount": total_rental_amount,
            "payment_status": payment_status,
            "payment_method": payment_method,
            "bill_number": bill_number,
        }), 201

    except Exception as e:

        connection.rollback()
        print("Borrow request error:", e)

        return jsonify({
            "message": "Unable to submit borrow request"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 2. STUDENT: VIEW MY BORROW REQUESTS
# -------------------------------------------------

@borrow_bp.route("/my-requests", methods=["GET"])
@token_required
def get_my_requests():

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT
                br.request_id,
                br.resource_id,
                r.resource_name,
                r.resource_image,
                c.category_name,
                br.start_date,
                br.end_date,
                br.rental_days,
                br.daily_price,
                br.total_rental_amount,
                br.request_date,
                br.request_status,
                br.payment_status,
                br.payment_method,
                br.paid_at,
                br.bill_number
            FROM borrow_requests br
            JOIN resources r
                ON br.resource_id = r.resource_id
            LEFT JOIN categories c
                ON r.category_id = c.category_id
            WHERE br.borrower_id = %s
            ORDER BY br.request_date DESC
        """, (request.user["user_id"],))

        requests = cursor.fetchall()

        return jsonify(requests), 200

    except Exception as e:

        print("My requests error:", e)

        return jsonify({
            "message": "Unable to retrieve borrow requests"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 3. ADMIN: VIEW ALL BORROW REQUESTS
# -------------------------------------------------

@borrow_bp.route("/all", methods=["GET"])
@admin_required
def get_all_requests():

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT
                br.request_id,
                br.resource_id,
                r.resource_name,
                r.owner_id,
                owner_u.full_name AS owner_name,
                owner_u.email AS owner_email,
                br.borrower_id,
                u.full_name AS borrower_name,
                u.email AS borrower_email,
                br.start_date,
                br.end_date,
                br.rental_days,
                br.daily_price,
                br.total_rental_amount,
                br.request_date,
                br.request_status,
                br.payment_status,
                br.payment_method,
                br.paid_at,
                br.bill_number
            FROM borrow_requests br
            JOIN resources r
                ON br.resource_id = r.resource_id
            JOIN users owner_u
                ON r.owner_id = owner_u.user_id
            JOIN users u
                ON br.borrower_id = u.user_id
            ORDER BY br.request_date DESC
        """)

        requests = cursor.fetchall()

        return jsonify(requests), 200

    except Exception as e:

        print("All requests error:", e)

        return jsonify({
            "message": "Unable to retrieve requests"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 4. ADMIN: APPROVE BORROW REQUEST
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/approve", methods=["PUT"])
@admin_required
def approve_request(request_id):

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM borrow_requests
            WHERE request_id = %s
            FOR UPDATE
        """, (request_id,))

        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Request not found"}), 404

        if borrow_request["request_status"] != "Pending":
            connection.rollback()
            return jsonify({
                "message": "Only pending requests can be approved"
            }), 409

        # Lock resource
        cursor.execute("""
            SELECT *
            FROM resources
            WHERE resource_id = %s
            FOR UPDATE
        """, (borrow_request["resource_id"],))

        resource = cursor.fetchone()

        if not resource:
            connection.rollback()
            return jsonify({"message": "Resource not found"}), 404

        if resource["approval_status"] != "Approved" or resource["availability_status"] != "Available":
            connection.rollback()
            return jsonify({
                "message": "Resource is no longer available"
            }), 409

        # Check overlapping active loans
        cursor.execute("""
            SELECT l.loan_id
            FROM loans l
            JOIN borrow_requests br
                ON l.request_id = br.request_id
            WHERE br.resource_id = %s
              AND l.loan_status IN ('Active', 'Overdue')
              AND br.start_date <= %s
              AND br.end_date >= %s
            FOR UPDATE
        """, (
            borrow_request["resource_id"],
            borrow_request["end_date"],
            borrow_request["start_date"]
        ))

        if cursor.fetchone():
            connection.rollback()
            return jsonify({
                "message": "Another active loan conflicts with these dates"
            }), 409

        # Create loan record
        cursor.execute("""
            INSERT INTO loans
            (
                request_id,
                issue_date,
                due_date,
                daily_rental_price,
                loan_status
            )
            VALUES (%s, %s, %s, %s, 'Active')
        """, (
            request_id,
            borrow_request["start_date"],
            borrow_request["end_date"],
            borrow_request["daily_price"] if borrow_request.get("daily_price") is not None else resource["rental_price"]
        ))

        loan_id = cursor.lastrowid

        # Update request status
        cursor.execute("""
            UPDATE borrow_requests
            SET request_status = 'Approved'
            WHERE request_id = %s
        """, (request_id,))

        # Mark resource as borrowed
        cursor.execute("""
            UPDATE resources
            SET availability_status = 'Borrowed'
            WHERE resource_id = %s
        """, (borrow_request["resource_id"],))

        # Notify borrower (owner identity kept strictly private)
        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            borrow_request["borrower_id"],
            f"Your borrow request #{request_id} for '{resource['resource_name']}' has been approved. Please collect it from the ShareSpace Admin desk."
        ))

        # Notify item owner anonymously (borrower identity kept strictly private)
        if resource["owner_id"] != borrow_request["borrower_id"]:
            cursor.execute("""
                INSERT INTO notifications (user_id, message)
                VALUES (%s, %s)
            """, (
                resource["owner_id"],
                f"Your listed item '{resource['resource_name']}' has been rented out via ShareSpace Admin (Loan #{loan_id}, {borrow_request['start_date']} to {borrow_request['end_date']})."
            ))

        connection.commit()

        return jsonify({
            "message": "Borrow request approved successfully",
            "request_id": request_id,
            "loan_id": loan_id,
            "status": "Approved"
        }), 200

    except Exception as e:

        connection.rollback()
        print("Approval error:", e)

        return jsonify({
            "message": "Unable to approve borrow request"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 5. ADMIN: REJECT BORROW REQUEST
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/reject", methods=["PUT"])
@admin_required
def reject_request(request_id):

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM borrow_requests
            WHERE request_id = %s
            FOR UPDATE
        """, (request_id,))

        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Request not found"}), 404

        if borrow_request["request_status"] != "Pending":
            connection.rollback()
            return jsonify({
                "message": "Only pending requests can be rejected"
            }), 409

        cursor.execute("""
            UPDATE borrow_requests
            SET request_status = 'Rejected'
            WHERE request_id = %s
        """, (request_id,))

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            borrow_request["borrower_id"],
            f"Your borrow request #{request_id} has been rejected."
        ))

        connection.commit()

        return jsonify({
            "message": "Borrow request rejected successfully",
            "request_id": request_id,
            "status": "Rejected"
        }), 200

    except Exception as e:

        connection.rollback()
        print("Rejection error:", e)

        return jsonify({
            "message": "Unable to reject borrow request"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 6. STUDENT: CANCEL PENDING REQUEST
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/cancel", methods=["PUT"])
@token_required
def cancel_request(request_id):

    connection = get_db_connection()

    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM borrow_requests
            WHERE request_id = %s
            FOR UPDATE
        """, (request_id,))

        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Request not found"}), 404

        if borrow_request["borrower_id"] != request.user["user_id"]:
            connection.rollback()
            return jsonify({
                "message": "You cannot cancel another user's request"
            }), 403

        if borrow_request["request_status"] != "Pending":
            connection.rollback()
            return jsonify({
                "message": "Only pending requests can be cancelled"
            }), 409

        cursor.execute("""
            UPDATE borrow_requests
            SET request_status = 'Cancelled'
            WHERE request_id = %s
        """, (request_id,))

        connection.commit()

        return jsonify({
            "message": "Borrow request cancelled successfully",
            "status": "Cancelled"
        }), 200

    except Exception as e:

        connection.rollback()
        print("Cancellation error:", e)

        return jsonify({
            "message": "Unable to cancel borrow request"
        }), 500

    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 7. STUDENT: PAY RENTAL FOR A BORROW REQUEST
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/pay", methods=["POST"])
@token_required
def pay_borrow_request(request_id):
    """Record a rental payment for a student's borrow request."""
    data = request.get_json(silent=True) or {}
    payment_method = (data.get("payment_method") or "").strip()

    if not payment_method:
        return jsonify({"message": "Payment method is required"}), 400

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        connection.start_transaction()
        cursor.execute(
            "SELECT * FROM borrow_requests WHERE request_id = %s FOR UPDATE",
            (request_id,),
        )
        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Borrow request not found"}), 404

        if borrow_request["borrower_id"] != request.user["user_id"]:
            connection.rollback()
            return jsonify({"message": "Access denied"}), 403

        if borrow_request["request_status"] in ("Rejected", "Cancelled"):
            connection.rollback()
            return jsonify({
                "message": "Cannot pay for a rejected or cancelled request"
            }), 409

        if borrow_request["payment_status"] == "Paid":
            connection.rollback()
            return jsonify({"message": "This rental bill has already been paid"}), 400

        if borrow_request["payment_status"] == "Pending":
            connection.rollback()
            return jsonify({
                "message": "A rental payment is already pending admin confirmation"
            }), 409

        total_amount = float(borrow_request["total_rental_amount"] or 0)
        new_status = "Paid" if total_amount == 0 else "Pending"

        cursor.execute("""
            UPDATE borrow_requests
            SET payment_status = %s,
                payment_method = %s,
                paid_at = CURRENT_TIMESTAMP
            WHERE request_id = %s
        """, (new_status, payment_method, request_id))

        if new_status == "Pending":
            cursor.execute("""
                SELECT u.full_name, r.resource_name
                FROM users u
                JOIN resources r ON r.resource_id = %s
                WHERE u.user_id = %s
            """, (borrow_request["resource_id"], request.user["user_id"]))
            info = cursor.fetchone() or {}
            borrower_name = info.get("full_name") or f"User #{request.user['user_id']}"
            res_name = info.get("resource_name") or f"Resource #{borrow_request['resource_id']}"
            bill_no = borrow_request["bill_number"] or f"SS-BILL-{request_id:05d}"
            notify_admins(
                cursor,
                f"Rental payment of ₹{total_amount:.2f} via {payment_method} submitted by {borrower_name} for '{res_name}' (Request #{request_id}, Bill {bill_no}). Pending admin approval.",
            )

        connection.commit()

        return jsonify({
            "message": (
                "No payment needed for free resource."
                if new_status == "Paid"
                else "Rental payment recorded! Pending administrator confirmation."
            ),
            "request_id": request_id,
            "payment_status": new_status,
            "payment_method": payment_method,
            "total_rental_amount": total_amount,
            "bill_number": borrow_request["bill_number"],
        }), 200
    except Exception as e:
        connection.rollback()
        print("Rental pay error:", e)
        return jsonify({"message": "Unable to record rental payment"}), 500
    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 8. ADMIN: CONFIRM RENTAL PAYMENT
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/confirm-payment", methods=["PUT"])
@admin_required
def confirm_borrow_payment(request_id):
    """Confirm receipt of a student's rental payment."""
    data = request.get_json(silent=True) or {}
    method_override = (data.get("payment_method") or "").strip() or None

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        connection.start_transaction()
        cursor.execute("""
            SELECT br.*, r.resource_name
            FROM borrow_requests br
            JOIN resources r ON br.resource_id = r.resource_id
            WHERE br.request_id = %s
            FOR UPDATE
        """, (request_id,))
        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Borrow request not found"}), 404

        if borrow_request["payment_status"] == "Paid":
            connection.rollback()
            return jsonify({"message": "Payment is already confirmed"}), 400

        final_method = (
            method_override
            or borrow_request["payment_method"]
            or "Cash at Admin Desk"
        )

        cursor.execute("""
            UPDATE borrow_requests
            SET payment_status = 'Paid',
                payment_method = %s,
                paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP)
            WHERE request_id = %s
        """, (final_method, request_id))

        bill_no = borrow_request["bill_number"] or f"SS-BILL-{request_id:05d}"
        total_amt = float(borrow_request["total_rental_amount"] or 0)

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            borrow_request["borrower_id"],
            f"Your rental payment of ₹{total_amt:.2f} for '{borrow_request['resource_name']}' (Bill {bill_no}) has been confirmed."
        ))

        connection.commit()
        return jsonify({
            "message": "Rental payment confirmed as Paid.",
            "request_id": request_id,
            "payment_status": "Paid",
            "payment_method": final_method,
            "bill_number": bill_no,
        }), 200
    except Exception as e:
        connection.rollback()
        print("Confirm rental payment error:", e)
        return jsonify({"message": "Unable to confirm rental payment"}), 500
    finally:
        cursor.close()
        connection.close()


# -------------------------------------------------
# 9. ADMIN: REJECT RENTAL PAYMENT
# -------------------------------------------------

@borrow_bp.route("/<int:request_id>/reject-payment", methods=["PUT"])
@admin_required
def reject_borrow_payment(request_id):
    """Reject a pending rental payment so the borrower can retry payment."""
    data = request.get_json(silent=True) or {}
    remarks = (data.get("remarks") or "").strip() or None

    connection = get_db_connection()
    if not connection:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)
    try:
        connection.start_transaction()
        cursor.execute("""
            SELECT br.*, r.resource_name
            FROM borrow_requests br
            JOIN resources r ON br.resource_id = r.resource_id
            WHERE br.request_id = %s
            FOR UPDATE
        """, (request_id,))
        borrow_request = cursor.fetchone()

        if not borrow_request:
            connection.rollback()
            return jsonify({"message": "Borrow request not found"}), 404

        if borrow_request["payment_status"] == "Paid":
            connection.rollback()
            return jsonify({"message": "Cannot reject an already confirmed payment"}), 409

        if borrow_request["payment_status"] != "Pending":
            connection.rollback()
            return jsonify({"message": "Only pending payments can be rejected"}), 409

        cursor.execute("""
            UPDATE borrow_requests
            SET payment_status = 'Rejected'
            WHERE request_id = %s
        """, (request_id,))

        bill_no = borrow_request["bill_number"] or f"SS-BILL-{request_id:05d}"
        total_amt = float(borrow_request["total_rental_amount"] or 0)

        cursor.execute("""
            INSERT INTO notifications (user_id, message)
            VALUES (%s, %s)
        """, (
            borrow_request["borrower_id"],
            f"Your rental payment of ₹{total_amt:.2f} for '{borrow_request['resource_name']}' (Bill {bill_no}) was rejected by the Admin."
            + (f" Reason: {remarks}" if remarks else " Please submit payment again.")
        ))

        connection.commit()
        return jsonify({
            "message": "Rental payment rejected. Borrower has been notified.",
            "request_id": request_id,
            "payment_status": "Rejected",
            "bill_number": bill_no,
        }), 200
    except Exception as e:
        connection.rollback()
        print("Reject rental payment error:", e)
        return jsonify({"message": "Unable to reject rental payment"}), 500
    finally:
        cursor.close()
        connection.close()
