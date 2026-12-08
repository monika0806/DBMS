
import "./StudentDashboard.css";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
    BookOpen,
    LayoutDashboard,
    ClipboardList,
    Bell,
    User,
    LogOut,
    ArrowLeft,
    ArrowRight,
    Search,
    RefreshCw,
    Wallet,
    RotateCcw,
    CreditCard,
    PlusCircle,
    Package,
    Pencil,
    Trash2,
    ShieldCheck,
    EyeOff,
    Upload,
    Printer,
    X
} from "lucide-react";

// Resource image helper


const getResourceImageUrl = (image, resourceName = "") => {
    if (image && String(image).trim()) {
        const imagePath = String(image).trim();

        if (/^https?:\/\//i.test(imagePath)) {
            return imagePath;
        }

        if (imagePath.startsWith("/resource-images/")) {
            return imagePath;
        }

        if (imagePath.startsWith("/")) {
            return `http://127.0.0.1:5000${imagePath}`;
        }

        return `http://127.0.0.1:5000/${imagePath}`;
    }

    const name = resourceName.toLowerCase();

    const imageMap = [
        {
            keywords: ["calculator"],
            url: "https://placehold.co/600x800?text=Scientific+Calculator"
        },
        {
            keywords: ["dbms", "data structures", "operating systems", "computer networks", "python"],
            url: "https://placehold.co/600x800?text=Textbook"
        },
        {
            keywords: ["arduino"],
            url: "https://placehold.co/600x800?text=Arduino+Kit"
        },
        {
            keywords: ["multimeter"],
            url: "https://placehold.co/600x800?text=Digital+Multimeter"
        },
        {
            keywords: ["breadboard", "jumper"],
            url: "https://placehold.co/600x800?text=Breadboard+Kit"
        },
        {
            keywords: ["raspberry"],
            url: "https://placehold.co/600x800?text=Raspberry+Pi"
        },
        {
            keywords: ["usb"],
            url: "https://placehold.co/600x800?text=USB+Drive"
        },
        {
            keywords: ["drawing"],
            url: "https://placehold.co/600x800?text=Drawing+Kit"
        },
        {
            keywords: ["soldering"],
            url: "https://placehold.co/600x800?text=Soldering+Kit"
        }
    ];

    const match = imageMap.find(item =>
        item.keywords.some(keyword => name.includes(keyword))
    );

    return match?.url ||
        "https://placehold.co/600x800?text=Resource";
};



function StudentDashboard() {
    const navigate = useNavigate();

    const savedUser = JSON.parse(localStorage.getItem("user") || "{}");

    // Navigation state
    const [activePage, setActivePage] = useState("overview");

    // Profile states
    const [profile, setProfile] = useState(savedUser);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [profileMessage, setProfileMessage] = useState("");
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileForm, setProfileForm] = useState({
        full_name: savedUser.full_name || "",
        phone: savedUser.phone || "",
        department: savedUser.department || ""
    });
    const [profileSaving, setProfileSaving] = useState(false);

    // Resource states
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");

    // Borrowing request states
    const [myRequests, setMyRequests] = useState([]);
    const [requestsLoading, setRequestsLoading] = useState(false);
    const [requestsError, setRequestsError] = useState("");

    // Notification states
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(false);
    const [notificationsError, setNotificationsError] = useState("");

    // Loans
    const [myLoans, setMyLoans] = useState([]);
    const [loansLoading, setLoansLoading] = useState(false);
    const [loansError, setLoansError] = useState("");

    // Returns
    const [myReturns, setMyReturns] = useState([]);
    const [returnsLoading, setReturnsLoading] = useState(false);
    const [returnsError, setReturnsError] = useState("");

    // Fines
    const [myFines, setMyFines] = useState([]);
    const [finesLoading, setFinesLoading] = useState(false);
    const [finesError, setFinesError] = useState("");

    // Payments
    const [myPayments, setMyPayments] = useState([]);
    const [myRentalPayments, setMyRentalPayments] = useState([]);
    const [paymentsLoading, setPaymentsLoading] = useState(false);
    const [paymentsError, setPaymentsError] = useState("");
    const [paymentMessage, setPaymentMessage] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [payingFineId, setPayingFineId] = useState(null);

    // Borrow form states
    const [selectedResource, setSelectedResource] = useState(null);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [payNow, setPayNow] = useState(false);
    const [rentalPaymentMethod, setRentalPaymentMethod] = useState("UPI");
    const [borrowMessage, setBorrowMessage] = useState("");
    const [borrowError, setBorrowError] = useState("");
    const [borrowLoading, setBorrowLoading] = useState(false);

    // Rental bill & post-request payment states
    const [billModalData, setBillModalData] = useState(null);
    const [payingRequestId, setPayingRequestId] = useState(null);
    const [inlinePayMethod, setInlinePayMethod] = useState("UPI");
    const [submittingRentalPay, setSubmittingRentalPay] = useState(false);
    const [rentalPayMessage, setRentalPayMessage] = useState("");
    const [rentalPayError, setRentalPayError] = useState("");

    // User listings (rent out items through admin)
    const [categories, setCategories] = useState([]);
    const [myListings, setMyListings] = useState([]);
    const [listingsLoading, setListingsLoading] = useState(false);
    const [listingsError, setListingsError] = useState("");
    const [listingMessage, setListingMessage] = useState("");
    const [listingFormError, setListingFormError] = useState("");
    const [listingSaving, setListingSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadImageSuccess, setUploadImageSuccess] = useState("");
    const [imagePreviewError, setImagePreviewError] = useState(false);
    const [editingListingId, setEditingListingId] = useState(null);
    const [showListingForm, setShowListingForm] = useState(false);
    const [listingForm, setListingForm] = useState({
        resource_name: "",
        category_id: "",
        description: "",
        condition_status: "Good",
        rental_price: "",
        market_value: "",
        resource_image: ""
    });

    // Today's date
    const getTodayDate = () => {
        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // Logout
    const handleLogout = () => {
        if (!window.confirm("Do you want to logout?")) {
            return;
        }
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

    // Fetch available resources (anonymized by backend)
    const fetchResources = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(
                "http://localhost:5000/api/resources/",
                {
                    headers: token
                        ? { Authorization: `Bearer ${token}` }
                        : {}
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load resources."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error("Invalid resource data received.");
            }

            setResources(data);

        } catch (err) {
            console.error("Resource fetch error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch categories for listing items
    const fetchCategories = useCallback(async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/resources/categories"
            );
            const data = await response.json();
            if (response.ok && Array.isArray(data.categories)) {
                setCategories(data.categories);
            }
        } catch (err) {
            console.error("Categories fetch error:", err);
        }
    }, []);

    // Fetch student's own listed items
    const fetchMyListings = useCallback(async () => {
        setListingsLoading(true);
        setListingsError("");

        try {
            const token = localStorage.getItem("token");
            if (!token) {
                throw new Error("Please log in again to view your listings.");
            }

            const response = await fetch(
                "http://localhost:5000/api/resources/my-listings",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load your listed items.");
            }

            setMyListings(Array.isArray(data.listings) ? data.listings : []);
        } catch (err) {
            console.error("My listings error:", err);
            setListingsError(err.message);
        } finally {
            setListingsLoading(false);
        }
    }, []);

    // Fetch student's borrowing requests
    const fetchMyRequests = useCallback(async () => {
        setRequestsLoading(true);
        setRequestsError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in again to view your requests.");
            }

            const response = await fetch(
                "http://localhost:5000/api/borrow/my-requests",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load borrowing requests."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error("Invalid request data received.");
            }

            setMyRequests(data);

        } catch (err) {
            console.error("My requests error:", err);
            setRequestsError(err.message);
        } finally {
            setRequestsLoading(false);
        }
    }, []);

    // Fetch student's notifications
    const fetchMyNotifications = useCallback(async () => {
        setNotificationsLoading(true);
        setNotificationsError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in again.");
            }

            const response = await fetch(
                "http://localhost:5000/api/notifications/my",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load notifications."
                );
            }

            setNotifications(
                Array.isArray(data.notifications)
                    ? data.notifications
                    : []
            );

        } catch (err) {
            console.error("Notifications error:", err);
            setNotificationsError(err.message);
        } finally {
            setNotificationsLoading(false);
        }
    }, []);


    // Fetch student's loans
    const fetchMyLoans = useCallback(async () => {
        setLoansLoading(true);
        setLoansError("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/loans/my",
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load loans.");
            }

            setMyLoans(
                Array.isArray(data) ? data :
                    Array.isArray(data.loans) ? data.loans : []
            );

        } catch (err) {
            setLoansError(err.message);
        } finally {
            setLoansLoading(false);
        }
    }, []);


    // Fetch student's returns
    const fetchMyReturns = useCallback(async () => {
        setReturnsLoading(true);
        setReturnsError("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/returns/my",
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load returns.");
            }

            setMyReturns(
                Array.isArray(data) ? data :
                    Array.isArray(data.returns) ? data.returns : []
            );

        } catch (err) {
            setReturnsError(err.message);
        } finally {
            setReturnsLoading(false);
        }
    }, []);


    // Fetch student's fines
    const fetchMyFines = useCallback(async () => {
        setFinesLoading(true);
        setFinesError("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/fines/my",
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load fines.");
            }

            setMyFines(
                Array.isArray(data.fines) ? data.fines : []
            );

        } catch (err) {
            setFinesError(err.message);
        } finally {
            setFinesLoading(false);
        }
    }, []);


    // Fetch student's payment history
    const fetchMyPayments = useCallback(async () => {
        setPaymentsLoading(true);
        setPaymentsError("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/payments/my",
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load payments.");
            }

            setMyPayments(
                Array.isArray(data.payments) ? data.payments : []
            );
            setMyRentalPayments(
                Array.isArray(data.rental_payments) ? data.rental_payments : []
            );

        } catch (err) {
            setPaymentsError(err.message);
        } finally {
            setPaymentsLoading(false);
        }
    }, []);

    // Create a pending payment record for a fine
    const handleCreatePayment = async (fineId) => {
        const paymentMethod = window.prompt(
            "Enter payment method (for example: UPI, Cash, or Bank Transfer):"
        );

        if (!paymentMethod || !paymentMethod.trim()) {
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setPaymentError("Please log in again.");
            return;
        }

        setPayingFineId(fineId);
        setPaymentMessage("");
        setPaymentError("");

        try {
            const response = await fetch(
                `http://localhost:5000/api/payments/fine/${fineId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        payment_method: paymentMethod.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to create payment record.");
            }

            setPaymentMessage(data.message || "Payment record created.");

            await fetchMyPayments();
            await fetchMyFines();

        } catch (err) {
            setPaymentError(err.message);
        } finally {
            setPayingFineId(null);
        }
    };

    // Fetch student profile
    const fetchProfile = useCallback(async () => {
        setProfileLoading(true);
        setProfileError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in again.");
            }

            const response = await fetch(
                "http://localhost:5000/api/auth/profile",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load profile."
                );
            }

            setProfile(data.user);

            setProfileForm({
                full_name: data.user.full_name || "",
                phone: data.user.phone || "",
                department: data.user.department || ""
            });

            localStorage.setItem("user", JSON.stringify(data.user));

        } catch (err) {
            console.error("Profile error:", err);
            setProfileError(err.message);
        } finally {
            setProfileLoading(false);
        }
    }, []);

    // Update student profile
    const handleProfileSave = async () => {
        if (!profileForm.full_name.trim()) {
            setProfileError("Full name is required.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setProfileError("Please log in again.");
            return;
        }

        setProfileSaving(true);
        setProfileError("");
        setProfileMessage("");

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/profile",
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(profileForm)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update profile."
                );
            }

            setProfile(data.user);

            setProfileForm({
                full_name: data.user.full_name || "",
                phone: data.user.phone || "",
                department: data.user.department || ""
            });

            localStorage.setItem("user", JSON.stringify(data.user));

            setIsEditingProfile(false);
            setProfileMessage("Profile updated successfully!");

        } catch (err) {
            console.error("Profile update error:", err);
            setProfileError(err.message);
        } finally {
            setProfileSaving(false);
        }
    };

    // Mark notification as read
    const markNotificationAsRead = async (notificationId) => {
        const token = localStorage.getItem("token");

        if (!token) {
            setNotificationsError("Please log in again.");
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/notifications/${notificationId}/read`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update notification."
                );
            }

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.notification_id === notificationId
                        ? { ...notification, is_read: 1 }
                        : notification
                )
            );

        } catch (err) {
            console.error("Mark notification error:", err);
            alert(err.message);
        }
    };

    // Load resources when Browse Resources opens
    useEffect(() => {
        if (activePage === "resources") {
            fetchResources();
        }
    }, [activePage, fetchResources]);

    // Load listings and categories when Rent Out Items opens
    useEffect(() => {
        if (activePage === "listings") {
            fetchCategories();
            fetchMyListings();
        }
    }, [activePage, fetchCategories, fetchMyListings]);

    useEffect(() => {
        if (activePage === "notifications") {
            fetchMyNotifications();
        }
    }, [activePage, fetchMyNotifications]);

    useEffect(() => {
        if (activePage === "loans") fetchMyLoans();
        if (activePage === "returns") fetchMyReturns();
        if (activePage === "fines") fetchMyFines();
        if (activePage === "payments") fetchMyPayments();
    }, [
        activePage,
        fetchMyLoans,
        fetchMyReturns,
        fetchMyFines,
        fetchMyPayments
    ]);

    // Load requests when My Requests opens
    useEffect(() => {
        if (activePage === "requests") {
            fetchMyRequests();
        }
    }, [activePage, fetchMyRequests]);

    // Load notifications when Notifications opens
    useEffect(() => {
        if (activePage === "notifications") {
            fetchMyNotifications();
        }
    }, [activePage, fetchMyNotifications]);

    // Load profile when My Profile opens
    useEffect(() => {
        if (activePage === "profile") {
            setProfileMessage("");
            setProfileError("");
            setIsEditingProfile(false);
            fetchProfile();
        }
    }, [activePage, fetchProfile]);

    // Count unread notifications
    const unreadCount = notifications.filter(
        (notification) => Number(notification.is_read) === 0
    ).length;

    // Filter resources (owner identity is strictly hidden)
    const filteredResources = resources.filter((resource) => {
        const search = searchTerm.toLowerCase();

        return (
            (resource.resource_name || "").toLowerCase().includes(search) ||
            (resource.category_name || "").toLowerCase().includes(search) ||
            (resource.description || "").toLowerCase().includes(search)
        );
    });

    // Navigation
    const openPage = (page) => {
        setActivePage(page);
    };

    // Format dates
    const formatDate = (value) => {
        if (!value) return "Not available";

        const dateValue = String(value).slice(0, 10);
        const parts = dateValue.split("-");

        if (parts.length !== 3) return dateValue;

        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    };

    // Format notification date and time
    const formatNotificationDate = (value) => {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleString();
    };

    // Calculate inclusive rental days between YYYY-MM-DD dates
    const calculateRentalDays = (startStr, endStr) => {
        if (!startStr || !endStr || endStr < startStr) return 0;
        const [sy, sm, sd] = startStr.split("-").map(Number);
        const [ey, em, ed] = endStr.split("-").map(Number);
        const startUtc = Date.UTC(sy, sm - 1, sd);
        const endUtc = Date.UTC(ey, em - 1, ed);
        const diffDays = Math.floor((endUtc - startUtc) / 86400000);
        return diffDays >= 0 ? diffDays + 1 : 0;
    };

    const escapeHtml = (value) =>
        String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    const openBillPreview = (bill) => {
        setBillModalData(bill);
    };

    const handlePrintBillDocument = (bill) => {
        if (!bill) return;
        const printWindow = window.open("", "_blank", "width=760,height=840");
        if (!printWindow) {
            window.print();
            return;
        }

        const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>ShareSpace Rental Bill - ${escapeHtml(bill.bill_number || "Estimate")}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 680px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1d4ed8; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 800; color: #1d4ed8; }
    .sub { color: #64748b; font-size: 13px; margin-top: 4px; }
    .meta { text-align: right; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 13px; }
    .box strong { display: block; color: #475569; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; font-size: 14px; }
    th { background: #eff6ff; color: #1e3a8a; }
    .total-row td { font-weight: 800; font-size: 16px; background: #f8fafc; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px dashed #cbd5e1; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">ShareSpace</div>
      <div class="sub">Admin-Mediated Anonymous Campus Rental Bill</div>
    </div>
    <div class="meta">
      <div><strong>Bill No:</strong> ${escapeHtml(bill.bill_number || "ESTIMATE")}</div>
      <div><strong>Date:</strong> ${escapeHtml(new Date().toLocaleDateString("en-IN"))}</div>
      <div><strong>Status:</strong> ${escapeHtml(bill.payment_status || "Unpaid")}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <strong>Borrower</strong>
      <div>${escapeHtml(profile.full_name || "Student")}</div>
      <div>${escapeHtml(profile.email || "")}</div>
    </div>
    <div class="box">
      <strong>Managed &amp; Issued By</strong>
      <div>ShareSpace Admin Desk</div>
      <div>Owner identity kept private</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th>Rental Period</th>
        <th>Days</th>
        <th>Price / Day</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${escapeHtml(bill.resource_name)}</td>
        <td>${escapeHtml(formatDate(bill.start_date))} to ${escapeHtml(formatDate(bill.end_date))}</td>
        <td>${escapeHtml(bill.rental_days)}</td>
        <td>₹${Number(bill.daily_price || 0).toFixed(2)}</td>
        <td>₹${Number(bill.total_rental_amount || 0).toFixed(2)}</td>
      </tr>
      <tr class="total-row">
        <td colspan="4" style="text-align:right;">Total Rental Payable</td>
        <td>₹${Number(bill.total_rental_amount || 0).toFixed(2)}</td>
      </tr>
    </tbody>
  </table>
  <div class="box">
    <strong>Payment Details</strong>
    <div>Payment Status: ${escapeHtml(bill.payment_status || "Unpaid")}</div>
    <div>Payment Method: ${escapeHtml(bill.payment_method || "Not selected yet")}</div>
  </div>
  <div class="footer">
    Note: All item handovers, returns, and payments are processed through the ShareSpace Admin desk.
  </div>
</body>
</html>`;

        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    // Submit borrowing request
    const handleBorrowRequest = async (resource, shouldPayNow = payNow) => {
        setBorrowMessage("");
        setBorrowError("");

        if (!startDate || !endDate) {
            setBorrowError(
                "Please select both start date and end date."
            );
            return;
        }

        if (startDate < getTodayDate()) {
            setBorrowError("Start date cannot be in the past.");
            return;
        }

        if (endDate < startDate) {
            setBorrowError("End date cannot be before start date.");
            return;
        }

        const rentalDays = calculateRentalDays(startDate, endDate);
        const dailyPrice = Number(resource.rental_price || 0);
        const totalAmount = rentalDays * dailyPrice;

        if (shouldPayNow && totalAmount > 0 && !rentalPaymentMethod.trim()) {
            setBorrowError("Please select a payment method.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setBorrowError("Please log in again.");
            return;
        }

        setBorrowLoading(true);

        try {
            const response = await fetch(
                "http://localhost:5000/api/borrow/requests",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        resource_id: resource.resource_id,
                        start_date: startDate,
                        end_date: endDate,
                        pay_now: shouldPayNow,
                        payment_method: shouldPayNow ? rentalPaymentMethod : null
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Unable to submit borrowing request."
                );
            }

            setBorrowMessage(
                `${data.message || "Borrowing request submitted!"} (${data.rental_days} day(s) • Total: ₹${Number(data.total_rental_amount || 0).toFixed(2)} • Bill: ${data.bill_number})`
            );

            setBillModalData({
                bill_number: data.bill_number,
                request_id: data.request_id,
                resource_name: resource.resource_name,
                start_date: startDate,
                end_date: endDate,
                rental_days: data.rental_days,
                daily_price: data.daily_price,
                total_rental_amount: data.total_rental_amount,
                payment_status: data.payment_status,
                payment_method: data.payment_method,
            });

            setSelectedResource(null);
            setStartDate("");
            setEndDate("");
            setPayNow(false);

            await fetchMyRequests();

        } catch (err) {
            console.error("Borrow request error:", err);
            setBorrowError(err.message);
        } finally {
            setBorrowLoading(false);
        }
    };

    const handlePayExistingRequest = async (requestId) => {
        if (!inlinePayMethod.trim()) {
            setRentalPayError("Please select a payment method.");
            return;
        }

        const token = localStorage.getItem("token");
        if (!token) {
            setRentalPayError("Please log in again.");
            return;
        }

        setSubmittingRentalPay(true);
        setRentalPayMessage("");
        setRentalPayError("");

        try {
            const response = await fetch(
                `http://localhost:5000/api/borrow/${requestId}/pay`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        payment_method: inlinePayMethod
                    })
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to record payment.");
            }

            setRentalPayMessage(data.message || "Payment recorded.");
            setPayingRequestId(null);

            await Promise.all([
                fetchMyRequests(),
                fetchMyLoans(),
                fetchMyPayments()
            ]);
        } catch (err) {
            setRentalPayError(err.message);
        } finally {
            setSubmittingRentalPay(false);
        }
    };

    const resetListingForm = () => {
        setListingForm({
            resource_name: "",
            category_id: categories[0]?.category_id ? String(categories[0].category_id) : "",
            description: "",
            condition_status: "Good",
            rental_price: "",
            market_value: "",
            resource_image: ""
        });
        setEditingListingId(null);
        setListingFormError("");
        setUploadImageSuccess("");
        setImagePreviewError(false);
    };

    const handleListingImageUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const token = localStorage.getItem("token");
        if (!token) {
            setListingFormError("Please log in again.");
            return;
        }

        setUploadingImage(true);
        setListingFormError("");
        setUploadImageSuccess("");
        setImagePreviewError(false);

        try {
            const formData = new FormData();
            formData.append("image", file);

            const response = await fetch(
                "http://127.0.0.1:5000/api/resources/upload-image",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to upload image.");
            }

            setListingForm((prev) => ({
                ...prev,
                resource_image: data.image_url
            }));
            setUploadImageSuccess(
                "Photo uploaded! Click the submit/save button below to apply it to your item."
            );
        } catch (err) {
            setListingFormError(err.message);
        } finally {
            setUploadingImage(false);
            event.target.value = "";
        }
    };

    const handleSaveListing = async (e) => {
        e.preventDefault();
        setListingMessage("");
        setListingFormError("");

        if (!listingForm.resource_name.trim() || !listingForm.category_id) {
            setListingFormError("Please enter an item name and select a category.");
            return;
        }

        const rentalPrice = Number(listingForm.rental_price || 0);
        const marketValue = Number(listingForm.market_value || 0);

        if (!Number.isFinite(rentalPrice) || rentalPrice < 0) {
            setListingFormError("Please enter a valid non-negative rental price.");
            return;
        }

        if (!Number.isFinite(marketValue) || marketValue < 0) {
            setListingFormError("Please enter a valid non-negative market value.");
            return;
        }

        const token = localStorage.getItem("token");
        if (!token) {
            setListingFormError("Please log in again.");
            return;
        }

        setListingSaving(true);

        try {
            const url = editingListingId
                ? `http://localhost:5000/api/resources/${editingListingId}`
                : "http://localhost:5000/api/resources/";
            const method = editingListingId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    resource_name: listingForm.resource_name.trim(),
                    category_id: Number(listingForm.category_id),
                    description: listingForm.description.trim(),
                    condition_status: listingForm.condition_status,
                    rental_price: rentalPrice,
                    market_value: marketValue,
                    resource_image: listingForm.resource_image.trim()
                })
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to save item listing.");
            }

            setListingMessage(data.message || "Item submitted for admin approval.");
            resetListingForm();
            setShowListingForm(false);
            await fetchMyListings();
        } catch (err) {
            setListingFormError(err.message);
        } finally {
            setListingSaving(false);
        }
    };

    const startEditingListing = (item) => {
        setEditingListingId(item.resource_id);
        setListingForm({
            resource_name: item.resource_name || "",
            category_id: String(item.category_id || ""),
            description: item.description || "",
            condition_status: item.condition_status || "Good",
            rental_price: String(item.rental_price ?? "0"),
            market_value: String(item.market_value ?? "0"),
            resource_image: item.resource_image || ""
        });
        setListingFormError("");
        setListingMessage("");
        setUploadImageSuccess("");
        setImagePreviewError(false);
        setShowListingForm(true);
        setTimeout(() => {
            document.querySelector(".listing-form-card")?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }, 50);
    };

    const handleToggleListingAvailability = async (item) => {
        const nextStatus =
            item.availability_status === "Available" ? "Unavailable" : "Available";
        const token = localStorage.getItem("token");
        if (!token) return;

        setListingMessage("");
        setListingsError("");

        try {
            const response = await fetch(
                `http://localhost:5000/api/resources/${item.resource_id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        availability_status: nextStatus
                    })
                }
            );
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to update availability.");
            }
            setListingMessage(
                nextStatus === "Available"
                    ? `"${item.resource_name}" is now available for rent.`
                    : `"${item.resource_name}" is paused and hidden from borrowers.`
            );
            await fetchMyListings();
        } catch (err) {
            setListingsError(err.message);
        }
    };

    const handleDeleteListing = async (item) => {
        if (
            !window.confirm(
                `Are you sure you want to remove "${item.resource_name}"?`
            )
        ) {
            return;
        }

        const token = localStorage.getItem("token");
        if (!token) return;

        setListingMessage("");
        setListingsError("");

        try {
            const response = await fetch(
                `http://localhost:5000/api/resources/${item.resource_id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to delete item.");
            }
            setListingMessage(data.message || "Item removed.");
            await fetchMyListings();
        } catch (err) {
            setListingsError(err.message);
        }
    };

    // Sidebar navigation items
    const navigationItems = [
        {
            id: "overview",
            label: "Overview",
            icon: LayoutDashboard
        },
        {
            id: "resources",
            label: "Browse Resources",
            icon: BookOpen
        },
        {
            id: "listings",
            label: "Rent Out Items",
            icon: PlusCircle
        },
        {
            id: "requests",
            label: "My Requests",
            icon: ClipboardList
        },
        {
            id: "notifications",
            label: "Notifications",
            icon: Bell
        },
        {
            id: "profile",
            label: "My Profile",
            icon: User
        },

        {
            id: "loans",
            label: "My Loans",
            icon: BookOpen
        },
        {
            id: "returns",
            label: "My Returns",
            icon: RotateCcw
        },
        {
            id: "fines",
            label: "My Fines",
            icon: Wallet
        },
        {
            id: "payments",
            label: "Payment History",
            icon: CreditCard
        },
    ];

    // Render resources
    const renderResources = () => {
        if (loading) {
            return (
                <div className="resource-message">
                    <div className="loading-spinner"></div>
                    <p>Loading available resources...</p>
                </div>
            );
        }

        if (error) {
            return (
                <div className="resource-message error-message">
                    <BookOpen size={35} />
                    <h3>Unable to load resources</h3>
                    <p>{error}</p>

                    <button
                        className="retry-button"
                        onClick={fetchResources}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        if (filteredResources.length === 0) {
            return (
                <div className="resource-message">
                    <BookOpen size={38} />

                    <h3>
                        {resources.length === 0
                            ? "No resources available"
                            : "No matching resources found"}
                    </h3>

                    <p>
                        {resources.length === 0
                            ? "Check back later for resources shared by students."
                            : "Try searching with a different keyword."}
                    </p>
                </div>
            );
        }

        return (
            <div className="resource-grid">
                {filteredResources.map((resource) => (
                    <div
                        className="resource-card"
                        key={resource.resource_id}
                    >
                        <div className="resource-card-image-wrapper">
                            <img
                                className="resource-card-image"
                                src={getResourceImageUrl(
                                    resource.resource_image,
                                    resource.resource_name
                                )}
                                alt={resource.resource_name || "Book cover"}
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src =
                                        "https://placehold.co/600x800?text=Book+Cover";
                                }}
                            />
                        </div>

                        <div className="resource-card-heading">
                            <h3>{resource.resource_name}</h3>

                            <span className="availability-badge">
                                {resource.availability_status}
                            </span>
                        </div>

                        <p className="resource-description">
                            {resource.description ||
                                "No description available."}
                        </p>

                        <div className="resource-details">
                            <p>
                                <strong>Category</strong>
                                <span>
                                    {resource.category_name || "Not specified"}
                                </span>
                            </p>

                            <p>
                                <strong>Managed By</strong>
                                <span>
                                    {resource.managed_by || "ShareSpace Admin"}
                                </span>
                            </p>

                            <p>
                                <strong>Condition</strong>
                                <span>
                                    {resource.condition_status || "Not specified"}
                                </span>
                            </p>
                        </div>

                        <div
                            className="resource-card-footer"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "stretch",
                                gap: "12px"
                            }}
                        >
                            <div style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center"
                            }}>
                                <span style={{
                                    display: "block",
                                    color: "#64748b",
                                    fontSize: "13px",
                                    fontWeight: "600"
                                }}>
                                    Estimated Market Value
                                </span>

                                <strong>
                                    ₹{Number(resource.market_value || 0).toLocaleString("en-IN")}
                                </strong>
                            </div>

                            <div style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center"
                            }}>
                                <span style={{
                                    display: "block",
                                    color: "#64748b",
                                    fontSize: "13px",
                                    fontWeight: "600"
                                }}>
                                    Borrowing Price (Per Day)
                                </span>

                                <strong style={{ color: "#15803d" }}>
                                    ₹{Number(resource.rental_price || 0).toLocaleString("en-IN")} / day
                                </strong>
                            </div>
                        </div>
                        {resource.is_own_item ? (
                            <button
                                className="borrow-button own-item-button"
                                disabled
                                title="You cannot borrow your own listed item"
                            >
                                Your Listed Item
                            </button>
                        ) : (
                            <button
                                className="borrow-button"
                                onClick={() => {
                                    setSelectedResource(resource.resource_id);
                                    setBorrowMessage("");
                                    setBorrowError("");
                                    setStartDate("");
                                    setEndDate("");
                                    setPayNow(false);
                                    setRentalPaymentMethod("UPI");
                                }}
                            >
                                Borrow This Resource
                            </button>
                        )}

                        {selectedResource === resource.resource_id && (() => {
                            const rentalDays = calculateRentalDays(startDate, endDate);
                            const dailyPrice = Number(resource.rental_price || 0);
                            const totalAmount = rentalDays * dailyPrice;

                            return (
                                <div className="borrow-form">
                                    <h3>
                                        Borrow {resource.resource_name}
                                    </h3>

                                    <label>Start Date</label>

                                    <input
                                        type="date"
                                        min={getTodayDate()}
                                        value={startDate}
                                        onChange={(e) =>
                                            setStartDate(e.target.value)
                                        }
                                    />

                                    <label>End Date</label>

                                    <input
                                        type="date"
                                        min={startDate || getTodayDate()}
                                        value={endDate}
                                        onChange={(e) =>
                                            setEndDate(e.target.value)
                                        }
                                    />

                                    {rentalDays > 0 && (
                                        <div className="rental-calc-box">
                                            <div className="rental-calc-row">
                                                <span>Price Per Day</span>
                                                <strong>₹{dailyPrice.toFixed(2)} / day</strong>
                                            </div>
                                            <div className="rental-calc-row">
                                                <span>Selected Days</span>
                                                <strong>{rentalDays} {rentalDays === 1 ? "day" : "days"}</strong>
                                            </div>
                                            <div className="rental-calc-row rental-calc-total">
                                                <span>Total Rental Amount</span>
                                                <strong>₹{totalAmount.toFixed(2)}</strong>
                                            </div>

                                            {totalAmount > 0 && (
                                                <div className="rental-payment-choice">
                                                    <label className="rental-pay-toggle">
                                                        <input
                                                            type="checkbox"
                                                            checked={payNow}
                                                            onChange={(e) => setPayNow(e.target.checked)}
                                                        />
                                                        <span>Pay now while submitting request</span>
                                                    </label>

                                                    {payNow && (
                                                        <div style={{ marginTop: "8px" }}>
                                                            <label>Payment Method</label>
                                                            <select
                                                                value={rentalPaymentMethod}
                                                                onChange={(e) => setRentalPaymentMethod(e.target.value)}
                                                            >
                                                                <option value="UPI">UPI</option>
                                                                <option value="Card">Card</option>
                                                                <option value="Net Banking">Net Banking</option>
                                                                <option value="Cash at Admin Desk">Cash at Admin Desk</option>
                                                            </select>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {borrowError && (
                                        <p className="borrow-error">
                                            {borrowError}
                                        </p>
                                    )}

                                    <div className="borrow-actions">
                                        <button
                                            className="submit-borrow-button"
                                            onClick={() =>
                                                handleBorrowRequest(resource, payNow)
                                            }
                                            disabled={borrowLoading}
                                        >
                                            {borrowLoading
                                                ? "Submitting..."
                                                : payNow && totalAmount > 0
                                                    ? `Pay ₹${totalAmount.toFixed(2)} & Submit`
                                                    : "Submit Request"}
                                        </button>

                                        {rentalDays > 0 && (
                                            <button
                                                type="button"
                                                className="print-bill-button"
                                                onClick={() =>
                                                    openBillPreview({
                                                        bill_number: "ESTIMATE",
                                                        resource_name: resource.resource_name,
                                                        start_date: startDate,
                                                        end_date: endDate,
                                                        rental_days: rentalDays,
                                                        daily_price: dailyPrice,
                                                        total_rental_amount: totalAmount,
                                                        payment_status: totalAmount === 0 ? "Free" : payNow ? "Pending" : "Unpaid",
                                                        payment_method: payNow ? rentalPaymentMethod : "Pay Later",
                                                    })
                                                }
                                                disabled={borrowLoading}
                                            >
                                                <Printer size={15} />
                                                Print Bill
                                            </button>
                                        )}

                                        <button
                                            className="cancel-borrow-button"
                                            onClick={() => {
                                                setSelectedResource(null);
                                                setBorrowError("");
                                                setStartDate("");
                                                setEndDate("");
                                                setPayNow(false);
                                            }}
                                            disabled={borrowLoading}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                ))}
            </div>
        );
    };

    // Render borrowing requests
    const renderMyRequests = () => {
        if (requestsLoading) {
            return (
                <div className="resource-message">
                    <div className="loading-spinner"></div>
                    <p>Loading your borrowing requests...</p>
                </div>
            );
        }

        if (requestsError) {
            return (
                <div className="resource-message error-message">
                    <ClipboardList size={35} />
                    <h3>Unable to load requests</h3>
                    <p>{requestsError}</p>

                    <button
                        className="retry-button"
                        onClick={fetchMyRequests}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        if (myRequests.length === 0) {
            return (
                <div className="resource-message">
                    <ClipboardList size={38} />

                    <h3>No borrowing requests yet</h3>

                    <p>
                        Browse available resources and submit
                        a borrowing request to see it here.
                    </p>

                    <button
                        className="retry-button"
                        onClick={() => openPage("resources")}
                    >
                        Browse Resources
                    </button>
                </div>
            );
        }

        return (
            <div className="my-requests-list">
                {rentalPayMessage && <div className="borrow-success">{rentalPayMessage}</div>}
                {rentalPayError && <div className="borrow-error">{rentalPayError}</div>}

                {myRequests.map((item) => {
                    const days = item.rental_days || calculateRentalDays(String(item.start_date).slice(0, 10), String(item.end_date).slice(0, 10)) || 1;
                    const daily = Number(item.daily_price || 0);
                    const total = Number(item.total_rental_amount ?? days * daily);
                    const canPay =
                        total > 0 &&
                        ((item.payment_status || "Unpaid") === "Unpaid" ||
                            item.payment_status === "Rejected") &&
                        item.request_status !== "Rejected" &&
                        item.request_status !== "Cancelled";

                    return (
                        <div
                            className="my-request-card"
                            key={item.request_id}
                        >
                            <div className="my-request-icon">
                                <BookOpen size={25} />
                            </div>

                            <div className="my-request-details">
                                <h3>{item.resource_name}</h3>

                                <p>Request ID: #{item.request_id} • Bill: {item.bill_number || `SS-BILL-${String(item.request_id).padStart(5, "0")}`}</p>
                                <p>Period: {formatDate(item.start_date)} to {formatDate(item.end_date)} ({days} {days === 1 ? "day" : "days"})</p>
                                <p>Rate: ₹{daily.toFixed(2)} / day • <strong>Total: ₹{total.toFixed(2)}</strong></p>
                                <p>
                                    Payment: <strong>{item.payment_status || "Unpaid"}</strong>
                                    {item.payment_method ? ` (${item.payment_method})` : ""}
                                </p>

                                <div className="rental-card-actions">
                                    {canPay && (
                                        payingRequestId === item.request_id ? (
                                            <div className="inline-pay-box">
                                                <select
                                                    value={inlinePayMethod}
                                                    onChange={(e) => setInlinePayMethod(e.target.value)}
                                                >
                                                    <option value="UPI">UPI</option>
                                                    <option value="Card">Card</option>
                                                    <option value="Net Banking">Net Banking</option>
                                                    <option value="Cash at Admin Desk">Cash at Admin Desk</option>
                                                </select>
                                                <button
                                                    className="submit-borrow-button"
                                                    disabled={submittingRentalPay}
                                                    onClick={() => handlePayExistingRequest(item.request_id)}
                                                >
                                                    {submittingRentalPay ? "Processing..." : `Confirm Pay ₹${total.toFixed(2)}`}
                                                </button>
                                                <button
                                                    className="cancel-borrow-button"
                                                    disabled={submittingRentalPay}
                                                    onClick={() => setPayingRequestId(null)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                className="submit-borrow-button"
                                                onClick={() => {
                                                    setPayingRequestId(item.request_id);
                                                    setRentalPayMessage("");
                                                    setRentalPayError("");
                                                }}
                                            >
                                                <CreditCard size={15} />
                                                Pay ₹{total.toFixed(2)}
                                            </button>
                                        )
                                    )}

                                    <button
                                        className="print-bill-button"
                                        onClick={() =>
                                            openBillPreview({
                                                bill_number: item.bill_number || `SS-BILL-${String(item.request_id).padStart(5, "0")}`,
                                                request_id: item.request_id,
                                                resource_name: item.resource_name,
                                                start_date: item.start_date,
                                                end_date: item.end_date,
                                                rental_days: days,
                                                daily_price: daily,
                                                total_rental_amount: total,
                                                payment_status: item.payment_status || "Unpaid",
                                                payment_method: item.payment_method,
                                            })
                                        }
                                    >
                                        <Printer size={15} />
                                        Print Bill
                                    </button>
                                </div>
                            </div>

                            <span
                                className={`request-status ${String(
                                    item.request_status || ""
                                ).toLowerCase()}`}
                            >
                                {item.request_status}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    // Render notifications
    const renderNotifications = () => {
        if (notificationsLoading) {
            return (
                <div className="resource-message">
                    <div className="loading-spinner"></div>
                    <p>Loading notifications...</p>
                </div>
            );
        }

        if (notificationsError) {
            return (
                <div className="resource-message error-message">
                    <Bell size={35} />
                    <h3>Unable to load notifications</h3>
                    <p>{notificationsError}</p>

                    <button
                        className="retry-button"
                        onClick={fetchMyNotifications}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        if (notifications.length === 0) {
            return (
                <div className="resource-message">
                    <Bell size={38} />
                    <h3>No notifications yet</h3>
                    <p>Your borrowing updates will appear here.</p>
                </div>
            );
        }

        return (
            <div className="notifications-list">
                {notifications.map((notification) => (
                    <div
                        className={`notification-card ${Number(notification.is_read) === 1
                            ? "read"
                            : "unread"
                            }`}
                        key={notification.notification_id}
                    >
                        <div className="notification-icon">
                            <Bell size={22} />
                        </div>

                        <div className="notification-details">
                            <p>{notification.message}</p>

                            <span>
                                {formatNotificationDate(notification.created_at)}
                            </span>

                            <strong>
                                {Number(notification.is_read) === 1
                                    ? "Read"
                                    : "Unread"}
                            </strong>
                        </div>

                        {Number(notification.is_read) === 0 && (
                            <button
                                className="mark-read-button"
                                onClick={() =>
                                    markNotificationAsRead(
                                        notification.notification_id
                                    )
                                }
                            >
                                Mark as read
                            </button>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    // Render My Loans
    const renderMyLoans = () => {
        if (loansLoading) return <p>Loading your loans...</p>;
        if (loansError) return <p className="borrow-error">{loansError}</p>;

        if (myLoans.length === 0) {
            return <p>You don't have any loans yet.</p>;
        }

        return (
            <div className="my-requests-list">
                {rentalPayMessage && <div className="borrow-success">{rentalPayMessage}</div>}
                {rentalPayError && <div className="borrow-error">{rentalPayError}</div>}

                {myLoans.map((loan) => {
                    const days = loan.rental_days || calculateRentalDays(String(loan.issue_date).slice(0, 10), String(loan.due_date).slice(0, 10)) || 1;
                    const daily = Number(loan.daily_price ?? loan.daily_rental_price ?? 0);
                    const total = Number(loan.total_rental_amount ?? days * daily);
                    const canPay =
                        total > 0 &&
                        ((loan.payment_status || "Unpaid") === "Unpaid" ||
                            loan.payment_status === "Rejected");

                    return (
                        <div className="my-request-card" key={loan.loan_id}>
                            <BookOpen size={25} />

                            <div className="my-request-details">
                                <h3>{loan.resource_name}</h3>
                                <p>Loan ID: #{loan.loan_id} • Request ID: #{loan.request_id}</p>
                                <p>Issue Date: {formatDate(loan.issue_date)} • Due Date: {formatDate(loan.due_date)}</p>
                                <p>Duration: {days} {days === 1 ? "day" : "days"} × ₹{daily.toFixed(2)}/day • <strong>Total: ₹{total.toFixed(2)}</strong></p>
                                <p>
                                    Payment: <strong>{loan.payment_status || "Unpaid"}</strong>
                                    {loan.payment_method ? ` (${loan.payment_method})` : ""}
                                    {loan.bill_number ? ` • Bill: ${loan.bill_number}` : ""}
                                </p>
                                {loan.actual_return_date && (
                                    <p>Returned: {formatDate(loan.actual_return_date)}</p>
                                )}

                                <div className="rental-card-actions">
                                    {canPay && (
                                        payingRequestId === loan.request_id ? (
                                            <div className="inline-pay-box">
                                                <select
                                                    value={inlinePayMethod}
                                                    onChange={(e) => setInlinePayMethod(e.target.value)}
                                                >
                                                    <option value="UPI">UPI</option>
                                                    <option value="Card">Card</option>
                                                    <option value="Net Banking">Net Banking</option>
                                                    <option value="Cash at Admin Desk">Cash at Admin Desk</option>
                                                </select>
                                                <button
                                                    className="submit-borrow-button"
                                                    disabled={submittingRentalPay}
                                                    onClick={() => handlePayExistingRequest(loan.request_id)}
                                                >
                                                    {submittingRentalPay ? "Processing..." : `Confirm Pay ₹${total.toFixed(2)}`}
                                                </button>
                                                <button
                                                    className="cancel-borrow-button"
                                                    disabled={submittingRentalPay}
                                                    onClick={() => setPayingRequestId(null)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                className="submit-borrow-button"
                                                onClick={() => {
                                                    setPayingRequestId(loan.request_id);
                                                    setRentalPayMessage("");
                                                    setRentalPayError("");
                                                }}
                                            >
                                                <CreditCard size={15} />
                                                Pay ₹{total.toFixed(2)}
                                            </button>
                                        )
                                    )}

                                    <button
                                        className="print-bill-button"
                                        onClick={() =>
                                            openBillPreview({
                                                bill_number: loan.bill_number || `SS-BILL-${String(loan.request_id).padStart(5, "0")}`,
                                                request_id: loan.request_id,
                                                loan_id: loan.loan_id,
                                                resource_name: loan.resource_name,
                                                start_date: loan.issue_date,
                                                end_date: loan.due_date,
                                                rental_days: days,
                                                daily_price: daily,
                                                total_rental_amount: total,
                                                payment_status: loan.payment_status || "Unpaid",
                                                payment_method: loan.payment_method,
                                            })
                                        }
                                    >
                                        <Printer size={15} />
                                        Print Bill
                                    </button>
                                </div>
                            </div>

                            <span className={`request-status ${(loan.loan_status || "").toLowerCase()}`}>
                                {loan.loan_status}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };


    // Render My Returns
    const renderMyReturns = () => {
        if (returnsLoading) return <p>Loading your returns...</p>;
        if (returnsError) return <p className="borrow-error">{returnsError}</p>;

        if (myReturns.length === 0) {
            return <p>You haven't returned any resources yet.</p>;
        }

        return (
            <div className="my-requests-list">
                {myReturns.map((item) => (
                    <div className="my-request-card" key={item.return_id}>
                        <RotateCcw size={25} />

                        <div className="my-request-details">
                            <h3>{item.resource_name}</h3>
                            <p>Return ID: #{item.return_id}</p>
                            <p>Loan ID: #{item.loan_id}</p>
                            <p>Return Date: {formatDate(item.actual_return_date)}</p>
                            <p>Condition: {item.resource_condition}</p>
                            {item.remarks && <p>Remarks: {item.remarks}</p>}
                        </div>
                    </div>
                ))}
            </div>
        );
    };


    // Render My Fines
    const renderMyFines = () => {
        if (finesLoading) return <p>Loading your fines...</p>;
        if (finesError) return <p className="borrow-error">{finesError}</p>;

        if (myFines.length === 0) {
            return <p>You currently have no fines. Great!</p>;
        }

        return (
            <>
                <div className="dashboard-cards">
                    <div className="dashboard-card">
                        <h3>Pending Fines</h3>
                        <h2>
                            ₹{myFines
                                .filter((fine) => fine.payment_status === "Pending")
                                .reduce((sum, fine) => sum + Number(fine.fine_amount || 0), 0)
                                .toFixed(2)}
                        </h2>
                    </div>

                    <div className="dashboard-card">
                        <h3>Paid Fines</h3>
                        <h2>
                            ₹{myFines
                                .filter((fine) => fine.payment_status === "Paid")
                                .reduce((sum, fine) => sum + Number(fine.fine_amount || 0), 0)
                                .toFixed(2)}
                        </h2>
                    </div>
                </div>

                <div className="my-requests-list">
                    {myFines.map((fine) => (
                        <div className="my-request-card" key={fine.fine_id}>
                            <Wallet size={25} />

                            <div className="my-request-details">
                                <h3>{fine.resource_name}</h3>
                                <p>Fine ID: #{fine.fine_id}</p>
                                <p>Loan ID: #{fine.loan_id}</p>
                                <p>Late Days: {fine.late_days}</p>
                                <p>Amount: ₹{Number(fine.fine_amount).toFixed(2)}</p>
                                <p>Due Date: {formatDate(fine.due_date)}</p>
                                <p>Payment Status: {fine.payment_status}</p>

                                {fine.payment_status === "Pending" && (
                                    <button
                                        className="submit-borrow-button"
                                        onClick={() => handleCreatePayment(fine.fine_id)}
                                        disabled={payingFineId === fine.fine_id}
                                    >
                                        {payingFineId === fine.fine_id
                                            ? "Creating record..."
                                            : "Record Payment"}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </>
        );
    };


    // Render Payment History
    const renderMyPayments = () => {
        if (paymentsLoading) return <p>Loading payment history...</p>;
        if (paymentsError) return <p className="borrow-error">{paymentsError}</p>;

        if (myRentalPayments.length === 0 && myPayments.length === 0) {
            return <p>You don&apos;t have any payment records yet.</p>;
        }

        return (
            <div>
                {myRentalPayments.length > 0 && (
                    <>
                        <h3 style={{ margin: "18px 0 12px" }}>Rental Payments</h3>
                        <div className="my-requests-list">
                            {myRentalPayments.map((rp) => (
                                <div className="my-request-card" key={`rp-${rp.request_id}`}>
                                    <CreditCard size={25} />
                                    <div className="my-request-details">
                                        <h3>{rp.resource_name}</h3>
                                        <p>Bill: {rp.bill_number || `SS-BILL-${String(rp.request_id).padStart(5, "0")}`} • Request ID: #{rp.request_id}</p>
                                        <p>Period: {formatDate(rp.start_date)} to {formatDate(rp.end_date)} ({rp.rental_days} day(s) × ₹{Number(rp.daily_price || 0).toFixed(2)}/day)</p>
                                        <p>Total Amount: <strong>₹{Number(rp.total_rental_amount || 0).toFixed(2)}</strong></p>
                                        <p>Method: {rp.payment_method || "Not selected"} • Status: <strong>{rp.payment_status}</strong></p>
                                        {rp.paid_at && <p>Submitted On: {formatNotificationDate(rp.paid_at)}</p>}
                                        <div className="rental-card-actions">
                                            <button
                                                className="print-bill-button"
                                                onClick={() =>
                                                    openBillPreview({
                                                        bill_number: rp.bill_number || `SS-BILL-${String(rp.request_id).padStart(5, "0")}`,
                                                        request_id: rp.request_id,
                                                        resource_name: rp.resource_name,
                                                        start_date: rp.start_date,
                                                        end_date: rp.end_date,
                                                        rental_days: rp.rental_days,
                                                        daily_price: rp.daily_price,
                                                        total_rental_amount: rp.total_rental_amount,
                                                        payment_status: rp.payment_status,
                                                        payment_method: rp.payment_method,
                                                    })
                                                }
                                            >
                                                <Printer size={15} />
                                                Print Bill
                                            </button>
                                        </div>
                                    </div>
                                    <span
                                        className={`request-status ${rp.payment_status === "Paid"
                                            ? "approved"
                                            : rp.payment_status === "Pending"
                                                ? "pending"
                                                : "rejected"
                                            }`}
                                    >
                                        {rp.payment_status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {myPayments.length > 0 && (
                    <>
                        <h3 style={{ margin: "24px 0 12px" }}>Fine Payments</h3>
                        <div className="my-requests-list">
                            {myPayments.map((payment) => (
                                <div className="my-request-card" key={payment.payment_id}>
                                    <CreditCard size={25} />

                                    <div className="my-request-details">
                                        <h3>{payment.resource_name}</h3>
                                        <p>Payment ID: #{payment.payment_id}</p>
                                        <p>Fine ID: #{payment.fine_id}</p>
                                        <p>Amount: ₹{Number(payment.amount).toFixed(2)}</p>
                                        <p>Method: {payment.payment_method || "Not specified"}</p>
                                        <p>Date: {formatNotificationDate(payment.payment_date)}</p>
                                        <p>Status: {payment.payment_status}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        );
    };

    // Render Student's Own Listed Items (Rent Out Through Admin)
    const renderMyListings = () => {
        if (listingsLoading) {
            return (
                <div className="resource-message">
                    <div className="loading-spinner"></div>
                    <p>Loading your listed items...</p>
                </div>
            );
        }

        if (listingsError) {
            return (
                <div className="resource-message error-message">
                    <Package size={35} />
                    <h3>Unable to load your listings</h3>
                    <p>{listingsError}</p>
                    <button className="retry-button" onClick={fetchMyListings}>
                        Try Again
                    </button>
                </div>
            );
        }

        if (myListings.length === 0) {
            return (
                <div className="resource-message">
                    <Package size={38} />
                    <h3>You haven&apos;t listed any items for rent yet</h3>
                    <p>
                        Click &quot;List New Item&quot; above to submit an item for admin review
                        and rent it out anonymously to other users.
                    </p>
                </div>
            );
        }

        return (
            <div className="resource-grid">
                {myListings.map((item) => (
                    <div className="resource-card listing-card" key={item.resource_id}>
                        <div className="resource-card-image-wrapper">
                            <img
                                className="resource-card-image"
                                src={getResourceImageUrl(item.resource_image, item.resource_name)}
                                alt={item.resource_name || "Listed item"}
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = "https://placehold.co/600x800?text=Item";
                                }}
                            />
                        </div>

                        <div className="resource-card-heading">
                            <h3>{item.resource_name}</h3>
                            <span
                                className={`request-status ${String(
                                    item.approval_status || ""
                                ).toLowerCase()}`}
                            >
                                {item.approval_status === "Pending"
                                    ? "Pending Admin"
                                    : item.approval_status}
                            </span>
                        </div>

                        <p className="resource-description">
                            {item.description || "No description provided."}
                        </p>

                        <div className="resource-details">
                            <p>
                                <strong>Category</strong>
                                <span>{item.category_name}</span>
                            </p>
                            <p>
                                <strong>Condition</strong>
                                <span>{item.condition_status}</span>
                            </p>
                            <p>
                                <strong>Availability</strong>
                                <span>{item.availability_status}</span>
                            </p>
                            <p>
                                <strong>Completed Rentals</strong>
                                <span>{item.completed_rentals || 0}</span>
                            </p>
                        </div>

                        {item.active_loan_status && (
                            <div className="listing-active-rental">
                                Currently rented out via Admin ({item.active_loan_status})
                                {item.active_due_date
                                    ? ` • Due: ${formatDate(item.active_due_date)}`
                                    : ""}
                            </div>
                        )}

                        {item.admin_remarks && (
                            <div className="listing-admin-remarks">
                                <strong>Admin Note:</strong> {item.admin_remarks}
                            </div>
                        )}

                        <div className="resource-card-footer">
                            <div className="resource-price-item">
                                <span>Estimated Market Value</span>
                                <strong>
                                    ₹{Number(item.market_value || 0).toLocaleString("en-IN")}
                                </strong>
                            </div>
                            <div className="resource-price-item">
                                <span>Rental Price (Per Day)</span>
                                <strong style={{ color: "#15803d" }}>
                                    ₹{Number(item.rental_price || 0).toLocaleString("en-IN")} / day
                                </strong>
                            </div>
                        </div>

                        <div className="listing-card-actions">
                            {item.approval_status === "Approved" &&
                                item.availability_status !== "Borrowed" && (
                                    <button
                                        className="retry-button"
                                        onClick={() => handleToggleListingAvailability(item)}
                                    >
                                        {item.availability_status === "Available"
                                            ? "Pause Listing"
                                            : "Make Available"}
                                    </button>
                                )}

                            {item.availability_status !== "Borrowed" && (
                                <button
                                    className="retry-button"
                                    onClick={() => startEditingListing(item)}
                                >
                                    <Pencil size={15} />
                                    Edit
                                </button>
                            )}

                            {item.availability_status !== "Borrowed" && (
                                <button
                                    className="cancel-borrow-button"
                                    onClick={() => handleDeleteListing(item)}
                                >
                                    <Trash2 size={15} />
                                    Remove
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="dashboard-container">

            {/* SIDEBAR */}

            <aside className="sidebar">
                <div className="sidebar-brand">
                    <div className="sidebar-brand-icon">
                        <BookOpen size={25} />
                    </div>

                    <h2>ShareSpace</h2>
                </div>

                <p className="sidebar-section-label">MENU</p>

                <nav className="sidebar-nav">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.id}
                                className={`nav-item ${activePage === item.id ? "active" : ""
                                    }`}
                                onClick={() => openPage(item.id)}
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>

                                {item.id === "notifications" &&
                                    unreadCount > 0 && (
                                        <span className="notification-count">
                                            {unreadCount}
                                        </span>
                                    )}
                            </button>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-user">
                        <div className="sidebar-user-avatar">
                            <User size={21} />
                        </div>

                        <div>
                            <strong>
                                {profile.full_name || "Student"}
                            </strong>

                            <span>Student Account</span>
                        </div>
                    </div>

                    <button
                        className="logout-button"
                        onClick={handleLogout}
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}

            <main className="dashboard-main">

                {/* HEADER */}

                <header className="dashboard-header">
                    <div>
                        <span className="dashboard-eyebrow">
                            STUDENT PORTAL
                        </span>

                        <h1>
                            {activePage === "overview" && "Student Dashboard"}
                            {activePage === "resources" && "Browse Resources"}
                            {activePage === "listings" && "Rent Out Items"}
                            {activePage === "requests" && "My Requests"}
                            {activePage === "notifications" && "Notifications"}
                            {activePage === "profile" && "My Profile"}
                            {activePage === "loans" && "My Loans"}
                            {activePage === "returns" && "My Returns"}
                            {activePage === "fines" && "My Fines"}
                            {activePage === "payments" && "Payment History"}


                        </h1>

                        <p>
                            Welcome back, {profile.full_name || "Student"}!
                        </p>
                    </div>

                    <div className="header-avatar">
                        <User size={23} />
                    </div>
                </header>

                {/* OVERVIEW PAGE */}

                {activePage === "overview" && (
                    <>
                        <section className="dashboard-intro">
                            <div>
                                <h2>Welcome to ShareSpace!</h2>

                                <p>
                                    Share resources, borrow what you need,
                                    and contribute to your campus community.
                                    Together, let's make learning easier.
                                </p>
                            </div>

                            <BookOpen size={75} />
                        </section>

                        <section className="dashboard-cards">
                            <button
                                className="dashboard-card"
                                onClick={() => openPage("resources")}
                            >
                                <div className="dashboard-card-icon blue">
                                    <BookOpen size={25} />
                                </div>

                                <h3>Browse Resources</h3>

                                <p>
                                    Discover books, calculators and
                                    academic equipment shared by students.
                                </p>

                                <span className="card-action">
                                    Explore Resources
                                    <ArrowRight size={15} />
                                </span>
                            </button>

                            <button
                                className="dashboard-card"
                                onClick={() => openPage("listings")}
                            >
                                <div className="dashboard-card-icon green">
                                    <PlusCircle size={25} />
                                </div>

                                <h3>Rent Out Items</h3>

                                <p>
                                    List your items for other students to rent
                                    anonymously through the Admin.
                                </p>

                                <span className="card-action">
                                    Manage My Listings
                                    <ArrowRight size={15} />
                                </span>
                            </button>

                            <button
                                className="dashboard-card"
                                onClick={() => openPage("requests")}
                            >
                                <div className="dashboard-card-icon purple">
                                    <ClipboardList size={25} />
                                </div>

                                <h3>My Requests</h3>

                                <p>
                                    Track your borrowing requests and
                                    check their current status.
                                </p>

                                <span className="card-action">
                                    View Requests
                                    <ArrowRight size={15} />
                                </span>
                            </button>

                            <button
                                className="dashboard-card"
                                onClick={() => openPage("notifications")}
                            >
                                <div className="dashboard-card-icon orange">
                                    <Bell size={25} />
                                </div>

                                <h3>Notifications</h3>

                                <p>
                                    Stay updated about your borrowing
                                    activity and requests.
                                </p>

                                <span className="card-action">
                                    View Notifications
                                    <ArrowRight size={15} />
                                </span>
                            </button>
                        </section>

                        <section className="dashboard-content welcome-panel">
                            <div>
                                <h2>Your Campus Sharing Community</h2>

                                <p>
                                    Find useful academic resources,
                                    connect with fellow students and
                                    make better use of available materials.
                                </p>
                            </div>

                            <div className="welcome-icon">
                                <BookOpen size={30} />
                            </div>
                        </section>
                    </>
                )}

                {/* BROWSE RESOURCES PAGE */}

                {activePage === "resources" && (
                    <section className="dashboard-content resources-panel">
                        <button
                            className="back-button"
                            onClick={() => openPage("overview")}
                        >
                            <ArrowLeft size={17} />
                            Back to Overview
                        </button>

                        <div className="section-heading">
                            <div>
                                <h2>Available Resources</h2>

                                <p>
                                    Find books, equipment and other
                                    resources shared by students.
                                </p>
                            </div>

                            <div className="section-heading-icon">
                                <BookOpen size={27} />
                            </div>
                        </div>

                        {borrowMessage && (
                            <div className="borrow-success">
                                {borrowMessage}
                            </div>
                        )}

                        <div className="resource-search">
                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search by resource or category..."
                                value={searchTerm}
                                onChange={(e) =>
                                    setSearchTerm(e.target.value)
                                }
                            />
                        </div>

                        {renderResources()}
                    </section>
                )}

                {/* RENT OUT ITEMS / MY LISTINGS PAGE */}

                {activePage === "listings" && (
                    <section className="dashboard-content resources-panel">
                        <button
                            className="back-button"
                            onClick={() => openPage("overview")}
                        >
                            <ArrowLeft size={17} />
                            Back to Overview
                        </button>

                        <div className="section-heading">
                            <div>
                                <h2>Rent Out Your Items</h2>
                                <p>
                                    List your items to rent to other users safely through the Admin.
                                </p>
                            </div>
                            <div className="section-heading-icon">
                                <PlusCircle size={27} />
                            </div>
                        </div>

                        <div className="privacy-banner">
                            <EyeOff size={20} />
                            <div>
                                <strong>Anonymous Admin-Mediated Rental</strong>
                                <p>
                                    Every listed item is verified and managed by the ShareSpace Admin.
                                    Borrowers never see your identity, and you will be notified anonymously
                                    when your item is rented or returned.
                                </p>
                            </div>
                        </div>

                        <div className="requests-toolbar listings-toolbar">
                            <button
                                className="submit-borrow-button"
                                onClick={() => {
                                    if (showListingForm && !editingListingId) {
                                        setShowListingForm(false);
                                    } else {
                                        resetListingForm();
                                        setShowListingForm(true);
                                    }
                                }}
                            >
                                <PlusCircle size={17} />
                                {showListingForm && !editingListingId
                                    ? "Hide Form"
                                    : "List New Item"}
                            </button>

                            <button
                                className="retry-button"
                                onClick={fetchMyListings}
                                disabled={listingsLoading}
                            >
                                <RefreshCw size={16} />
                                Refresh Listings
                            </button>
                        </div>

                        {listingMessage && (
                            <div className="borrow-success">{listingMessage}</div>
                        )}

                        {showListingForm && (
                            <form className="listing-form-card" onSubmit={handleSaveListing}>
                                <h3>
                                    {editingListingId
                                        ? "Edit Item Listing (Re-submits for Admin Approval)"
                                        : "Submit a New Item for Admin Approval"}
                                </h3>

                                <div className="listing-form-grid">
                                    <div>
                                        <label>Item Name *</label>
                                        <input
                                            type="text"
                                            maxLength={150}
                                            placeholder="e.g. Casio FX-991EX Calculator"
                                            value={listingForm.resource_name}
                                            onChange={(e) =>
                                                setListingForm({
                                                    ...listingForm,
                                                    resource_name: e.target.value
                                                })
                                            }
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label>Category *</label>
                                        <select
                                            value={listingForm.category_id}
                                            onChange={(e) =>
                                                setListingForm({
                                                    ...listingForm,
                                                    category_id: e.target.value
                                                })
                                            }
                                            required
                                        >
                                            <option value="">Select category</option>
                                            {categories.map((cat) => (
                                                <option
                                                    key={cat.category_id}
                                                    value={cat.category_id}
                                                >
                                                    {cat.category_name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label>Condition *</label>
                                        <select
                                            value={listingForm.condition_status}
                                            onChange={(e) =>
                                                setListingForm({
                                                    ...listingForm,
                                                    condition_status: e.target.value
                                                })
                                            }
                                        >
                                            <option value="New">New</option>
                                            <option value="Good">Good</option>
                                            <option value="Fair">Fair</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label>Rental Price Per Day (₹) *</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            placeholder="e.g. 20"
                                            value={listingForm.rental_price}
                                            onChange={(e) =>
                                                setListingForm({
                                                    ...listingForm,
                                                    rental_price: e.target.value
                                                })
                                            }
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label>Estimated Market Value (₹)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            placeholder="e.g. 1200"
                                            value={listingForm.market_value}
                                            onChange={(e) =>
                                                setListingForm({
                                                    ...listingForm,
                                                    market_value: e.target.value
                                                })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label>Upload Photo (optional)</label>
                                        <label className="upload-file-label">
                                            <Upload size={16} />
                                            <span>
                                                {uploadingImage
                                                    ? "Uploading..."
                                                    : "Choose image file"}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={handleListingImageUpload}
                                                disabled={uploadingImage}
                                            />
                                        </label>
                                    </div>
                                </div>

                                <label>Image URL or Path (optional)</label>
                                <input
                                    type="text"
                                    placeholder="https://... or uploaded path"
                                    value={listingForm.resource_image}
                                    onChange={(e) => {
                                        setImagePreviewError(false);
                                        setUploadImageSuccess("");
                                        setListingForm({
                                            ...listingForm,
                                            resource_image: e.target.value
                                        });
                                    }}
                                />

                                {uploadImageSuccess && (
                                    <p className="borrow-success" style={{ marginTop: "10px" }}>
                                        {uploadImageSuccess}
                                    </p>
                                )}

                                {listingForm.resource_image.trim() && (
                                    <div className="listing-image-preview-box">
                                        {!imagePreviewError ? (
                                            <img
                                                src={getResourceImageUrl(
                                                    listingForm.resource_image,
                                                    listingForm.resource_name
                                                )}
                                                alt="Item preview"
                                                className="listing-image-preview"
                                                onError={() => setImagePreviewError(true)}
                                            />
                                        ) : (
                                            <p className="borrow-error">
                                                This URL does not load as an image (it looks like a webpage link rather than a direct image file). Please upload a photo file above or paste a direct image URL.
                                            </p>
                                        )}
                                    </div>
                                )}

                                <label>Description</label>
                                <textarea
                                    rows={3}
                                    placeholder="Describe your item, accessories included, and any usage notes..."
                                    value={listingForm.description}
                                    onChange={(e) =>
                                        setListingForm({
                                            ...listingForm,
                                            description: e.target.value
                                        })
                                    }
                                />

                                {listingFormError && (
                                    <p className="borrow-error">{listingFormError}</p>
                                )}

                                <div className="borrow-actions">
                                    <button
                                        type="submit"
                                        className="submit-borrow-button"
                                        disabled={listingSaving || uploadingImage}
                                    >
                                        <ShieldCheck size={17} />
                                        {listingSaving
                                            ? "Submitting..."
                                            : editingListingId
                                                ? "Save & Re-submit"
                                                : "Submit for Admin Approval"}
                                    </button>
                                    <button
                                        type="button"
                                        className="cancel-borrow-button"
                                        onClick={() => {
                                            resetListingForm();
                                            setShowListingForm(false);
                                        }}
                                        disabled={listingSaving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}

                        {renderMyListings()}
                    </section>
                )}

                {/* MY REQUESTS PAGE */}

                {activePage === "requests" && (
                    <section className="dashboard-content requests-panel">
                        <div className="section-heading">
                            <div>
                                <h2>My Borrowing Requests</h2>

                                <p>
                                    Track your borrowing requests and their status.
                                </p>
                            </div>

                            <div className="section-heading-icon">
                                <ClipboardList size={27} />
                            </div>
                        </div>

                        <div className="requests-toolbar">
                            <button
                                className="retry-button"
                                onClick={fetchMyRequests}
                                disabled={requestsLoading}
                            >
                                <RefreshCw size={16} />
                                Refresh Requests
                            </button>
                        </div>

                        {renderMyRequests()}

                        <button
                            className="back-button"
                            onClick={() => openPage("resources")}
                        >
                            <ArrowLeft size={17} />
                            Browse Resources
                        </button>
                    </section>
                )}

                {/* MY LOANS PAGE */}
                {activePage === "loans" && (
                    <section className="dashboard-content">
                        <div className="section-heading">
                            <div>
                                <h2>My Loans</h2>
                                <p>View your borrowed resources and due dates.</p>
                            </div>
                            <BookOpen size={27} />
                        </div>

                        <button className="retry-button" onClick={fetchMyLoans} disabled={loansLoading}>
                            <RefreshCw size={16} /> Refresh Loans
                        </button>

                        {renderMyLoans()}
                    </section>
                )}

                {/* MY RETURNS PAGE */}
                {activePage === "returns" && (
                    <section className="dashboard-content">
                        <div className="section-heading">
                            <div>
                                <h2>My Returns</h2>
                                <p>View your returned resources and their condition.</p>
                            </div>
                            <RotateCcw size={27} />
                        </div>

                        <button className="retry-button" onClick={fetchMyReturns} disabled={returnsLoading}>
                            <RefreshCw size={16} /> Refresh Returns
                        </button>

                        {renderMyReturns()}
                    </section>
                )}

                {/* MY FINES PAGE */}
                {activePage === "fines" && (
                    <section className="dashboard-content">
                        <div className="section-heading">
                            <div>
                                <h2>My Fines</h2>
                                <p>Review any late-return fines and their payment status.</p>
                            </div>
                            <Wallet size={27} />
                        </div>

                        {paymentMessage && <div className="borrow-success">{paymentMessage}</div>}
                        {paymentError && <div className="borrow-error">{paymentError}</div>}

                        <button className="retry-button" onClick={fetchMyFines} disabled={finesLoading}>
                            <RefreshCw size={16} /> Refresh Fines
                        </button>

                        {renderMyFines()}
                    </section>
                )}

                {/* PAYMENT HISTORY PAGE */}
                {activePage === "payments" && (
                    <section className="dashboard-content">
                        <div className="section-heading">
                            <div>
                                <h2>Payment History</h2>
                                <p>View your payment records and their current status.</p>
                            </div>
                            <CreditCard size={27} />
                        </div>

                        <button className="retry-button" onClick={fetchMyPayments} disabled={paymentsLoading}>
                            <RefreshCw size={16} /> Refresh Payments
                        </button>

                        {renderMyPayments()}
                    </section>
                )}

                {/* NOTIFICATIONS PAGE */}

                {activePage === "notifications" && (
                    <section className="dashboard-content notifications-panel">
                        <div className="section-heading">
                            <div>
                                <h2>Your Notifications</h2>

                                <p>
                                    Stay updated about your borrowing requests.
                                </p>
                            </div>

                            <div className="section-heading-icon">
                                <Bell size={27} />
                            </div>
                        </div>

                        <div className="requests-toolbar">
                            <button
                                className="retry-button"
                                onClick={fetchMyNotifications}
                                disabled={notificationsLoading}
                            >
                                <RefreshCw size={16} />
                                Refresh Notifications
                            </button>
                        </div>

                        {renderNotifications()}
                    </section>
                )}

                {/* PROFILE PAGE */}

                {activePage === "profile" && (
                    <section className="dashboard-content profile-panel">
                        <div className="section-heading">
                            <div>
                                <h2>My Profile</h2>
                                <p>
                                    View and manage your personal information.
                                </p>
                            </div>

                            <div className="section-heading-icon">
                                <User size={27} />
                            </div>
                        </div>

                        {profileLoading ? (
                            <div className="resource-message">
                                <div className="loading-spinner"></div>
                                <p>Loading your profile...</p>
                            </div>
                        ) : profileError && !profile.full_name ? (
                            <div className="resource-message error-message">
                                <p>{profileError}</p>

                                <button
                                    className="retry-button"
                                    onClick={fetchProfile}
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="profile-heading">
                                    <div className="profile-avatar">
                                        <User size={32} />
                                    </div>

                                    <div>
                                        <h2>
                                            {profile.full_name || "Student"}
                                        </h2>
                                        <p>Student Account</p>
                                    </div>
                                </div>

                                {profileMessage && (
                                    <div className="borrow-success">
                                        {profileMessage}
                                    </div>
                                )}

                                {profileError && (
                                    <div className="borrow-error">
                                        {profileError}
                                    </div>
                                )}

                                <div className="profile-details">
                                    <div>
                                        <span>Full Name</span>

                                        {isEditingProfile ? (
                                            <input
                                                type="text"
                                                value={profileForm.full_name}
                                                maxLength={100}
                                                onChange={(e) =>
                                                    setProfileForm({
                                                        ...profileForm,
                                                        full_name: e.target.value
                                                    })
                                                }
                                            />
                                        ) : (
                                            <strong>
                                                {profile.full_name || "Not available"}
                                            </strong>
                                        )}
                                    </div>

                                    <div>
                                        <span>Email Address</span>
                                        <strong>
                                            {profile.email || "Not available"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Phone Number</span>

                                        {isEditingProfile ? (
                                            <input
                                                type="tel"
                                                value={profileForm.phone}
                                                maxLength={15}
                                                onChange={(e) =>
                                                    setProfileForm({
                                                        ...profileForm,
                                                        phone: e.target.value
                                                    })
                                                }
                                                placeholder="Enter phone number"
                                            />
                                        ) : (
                                            <strong>
                                                {profile.phone || "Not added"}
                                            </strong>
                                        )}
                                    </div>

                                    <div>
                                        <span>Department</span>

                                        {isEditingProfile ? (
                                            <input
                                                type="text"
                                                value={profileForm.department}
                                                maxLength={100}
                                                onChange={(e) =>
                                                    setProfileForm({
                                                        ...profileForm,
                                                        department: e.target.value
                                                    })
                                                }
                                                placeholder="Enter department"
                                            />
                                        ) : (
                                            <strong>
                                                {profile.department || "Not added"}
                                            </strong>
                                        )}
                                    </div>

                                    <div>
                                        <span>Account Role</span>
                                        <strong>
                                            {profile.role || "Student"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="profile-actions">
                                    {isEditingProfile ? (
                                        <>
                                            <button
                                                className="submit-borrow-button"
                                                onClick={handleProfileSave}
                                                disabled={profileSaving}
                                            >
                                                {profileSaving
                                                    ? "Saving..."
                                                    : "Save Changes"}
                                            </button>

                                            <button
                                                className="cancel-borrow-button"
                                                onClick={() => {
                                                    setProfileForm({
                                                        full_name: profile.full_name || "",
                                                        phone: profile.phone || "",
                                                        department: profile.department || ""
                                                    });

                                                    setIsEditingProfile(false);
                                                    setProfileError("");
                                                }}
                                                disabled={profileSaving}
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            className="submit-borrow-button"
                                            onClick={() => {
                                                setProfileMessage("");
                                                setProfileError("");
                                                setIsEditingProfile(true);
                                            }}
                                        >
                                            Edit Profile
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </section>
                )}

            </main>

            {billModalData && (
                <div className="bill-modal-backdrop" role="dialog" aria-modal="true">
                    <div className="bill-modal-card">
                        <div className="bill-modal-header">
                            <div>
                                <span className="dashboard-eyebrow">SHARESPACE BILL</span>
                                <h2>Rental Bill &amp; Receipt</h2>
                            </div>
                            <button
                                className="bill-close-btn"
                                onClick={() => setBillModalData(null)}
                                aria-label="Close bill"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="bill-modal-meta">
                            <div>
                                <span>Bill Number</span>
                                <strong>{billModalData.bill_number || "ESTIMATE"}</strong>
                            </div>
                            <div>
                                <span>Payment Status</span>
                                <strong>{billModalData.payment_status || "Unpaid"}</strong>
                            </div>
                            <div>
                                <span>Borrower</span>
                                <strong>{profile.full_name || "Student"}</strong>
                            </div>
                            <div>
                                <span>Managed By</span>
                                <strong>ShareSpace Admin Desk</strong>
                            </div>
                        </div>

                        <div className="bill-modal-summary">
                            <div>
                                <span>Item</span>
                                <strong>{billModalData.resource_name}</strong>
                            </div>
                            <div>
                                <span>Rental Dates</span>
                                <strong>
                                    {formatDate(billModalData.start_date)} to {formatDate(billModalData.end_date)}
                                </strong>
                            </div>
                            <div>
                                <span>Duration</span>
                                <strong>
                                    {billModalData.rental_days}{" "}
                                    {Number(billModalData.rental_days) === 1 ? "day" : "days"}
                                </strong>
                            </div>
                            <div>
                                <span>Rate Per Day</span>
                                <strong>₹{Number(billModalData.daily_price || 0).toFixed(2)} / day</strong>
                            </div>
                            <div>
                                <span>Payment Method</span>
                                <strong>{billModalData.payment_method || "Not selected"}</strong>
                            </div>
                            <div className="bill-modal-total">
                                <span>Total Amount</span>
                                <strong>₹{Number(billModalData.total_rental_amount || 0).toFixed(2)}</strong>
                            </div>
                        </div>

                        <div className="bill-modal-actions">
                            <button
                                className="submit-borrow-button"
                                onClick={() => handlePrintBillDocument(billModalData)}
                            >
                                <Printer size={16} />
                                Print / Save PDF
                            </button>
                            <button
                                className="cancel-borrow-button"
                                onClick={() => setBillModalData(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StudentDashboard;
