"""Helper to send activity notifications to all administrator accounts."""


def notify_admins(cursor, message):
    """Insert a notification row for every admin user using the active cursor."""
    cursor.execute("SELECT user_id FROM users WHERE role = 'admin'")
    admins = cursor.fetchall()
    for admin in admins:
        admin_id = admin["user_id"] if isinstance(admin, dict) else admin[0]
        cursor.execute(
            "INSERT INTO notifications (user_id, message) VALUES (%s, %s)",
            (admin_id, message),
        )
