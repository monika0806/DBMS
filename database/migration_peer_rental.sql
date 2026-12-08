-- ShareSpace Migration: Admin-Mediated Anonymous Peer-to-Peer Rentals
-- Adds approval_status and admin_remarks to resources so user-listed items
-- go through administrator review before becoming available to borrowers.

ALTER TABLE resources
  ADD COLUMN approval_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Approved' AFTER availability_status,
  ADD COLUMN admin_remarks TEXT NULL AFTER approval_status;
