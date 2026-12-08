-- ShareSpace Migration: Per-Day Rental Calculation, Payment & Billing
-- Adds rental day count, per-day snapshot rate, total amount, payment status/method, and bill number to borrow_requests.

ALTER TABLE borrow_requests
  ADD COLUMN rental_days INT NOT NULL DEFAULT 1 AFTER end_date,
  ADD COLUMN daily_price DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER rental_days,
  ADD COLUMN total_rental_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER daily_price,
  ADD COLUMN payment_status ENUM('Unpaid', 'Pending', 'Paid', 'Rejected') NOT NULL DEFAULT 'Unpaid' AFTER request_status,
  ADD COLUMN payment_method VARCHAR(50) NULL AFTER payment_status,
  ADD COLUMN paid_at TIMESTAMP NULL AFTER payment_method,
  ADD COLUMN bill_number VARCHAR(40) NULL AFTER paid_at;

UPDATE borrow_requests br
JOIN resources r ON br.resource_id = r.resource_id
SET
  br.rental_days = GREATEST(1, DATEDIFF(br.end_date, br.start_date) + 1),
  br.daily_price = r.rental_price,
  br.total_rental_amount = GREATEST(1, DATEDIFF(br.end_date, br.start_date) + 1) * r.rental_price,
  br.bill_number = CONCAT('SS-BILL-', LPAD(br.request_id, 5, '0'));
