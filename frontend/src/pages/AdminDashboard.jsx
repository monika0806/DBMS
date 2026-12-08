
import "./AdminDashboard.css";

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
    Users,
    RotateCcw,
    CalendarDays,
    CreditCard,
    BookOpen,
    ClipboardList,
    Bell,
    LogOut,
    ShieldCheck,
    CheckCircle,
    XCircle,
    Clock,
    RefreshCw,
    Search,
    Mail,
    Phone,
    Building2,
    Pencil,
    Save,
    X,
    Filter,
    Package,
    Trash2
} from "lucide-react";

import API from "../services/api";

function AdminDashboard() {
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("user") || "{}");

    // RESOURCE IMAGE URL HELPER
    const getResourceImage = (image) => {
        if (!image) {
            return "https://placehold.co/600x400?text=No+Image";
        }

        if (
            image.startsWith("http://") ||
            image.startsWith("https://")
        ) {
            return image;
        }

        const baseURL =
            API.defaults?.baseURL || "http://127.0.0.1:5000/api";

        const serverURL = baseURL.replace(/\/api\/?$/, "");

        return `${serverURL}/${image.replace(/^\/+/, "")}`;
    };

    // BORROWING REQUEST STATES
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(null);

    // STUDENT STATES
    const [students, setStudents] = useState([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [userSearch, setUserSearch] = useState("");
    const [usersError, setUsersError] = useState("");

    // RESOURCE STATES
    const [resources, setResources] = useState([]);
    const [resourcesLoading, setResourcesLoading] = useState(true);
    const [resourceSearch, setResourceSearch] = useState("");
    const [resourceFilter, setResourceFilter] = useState("All");
    const [approvalFilter, setApprovalFilter] = useState("All");
    const [resourceError, setResourceError] = useState("");
    const [resourceMessage, setResourceMessage] = useState("");
    const [editingResource, setEditingResource] = useState(null);
    const [savingResource, setSavingResource] = useState(false);
    const [processingListing, setProcessingListing] = useState(null);

    const [resourceForm, setResourceForm] = useState({
        resource_name: "",
        description: "",
        category_id: "",
        condition_status: "Good",
        rental_price: "0",
        market_value: "0",
        availability_status: "Available",
        resource_image: ""
    });

    // LOAN AND RETURN STATES
    const [loans, setLoans] = useState([]);
    const [loansLoading, setLoansLoading] = useState(false);
    const [loansError, setLoansError] = useState("");

    const [returns, setReturns] = useState([]);
    const [returnsLoading, setReturnsLoading] = useState(false);
    const [returnsError, setReturnsError] = useState("");

    const [returningLoanId, setReturningLoanId] = useState(null);
    const [returnCondition, setReturnCondition] = useState("Good");
    const [returnRemarks, setReturnRemarks] = useState("");
    const [returnMessage, setReturnMessage] = useState("");


    // FINE STATES
    const [fines, setFines] = useState([]);
    const [finesLoading, setFinesLoading] = useState(false);
    const [finesError, setFinesError] = useState("");

    // PAYMENT STATES
    const [payments, setPayments] = useState([]);
    const [rentalPayments, setRentalPayments] = useState([]);
    const [paymentsLoading, setPaymentsLoading] = useState(false);
    const [paymentsError, setPaymentsError] = useState("");
    const [paymentActionMessage, setPaymentActionMessage] = useState("");
    const [updatingPayment, setUpdatingPayment] = useState(null);

    // ADMIN INBOX & NOTIFICATION STATES
    const [adminInbox, setAdminInbox] = useState([]);
    const [adminInboxLoading, setAdminInboxLoading] = useState(true);
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(true);
    const [notificationSearch, setNotificationSearch] = useState("");
    const [notificationFilter, setNotificationFilter] = useState("All");
    const [deletingNotification, setDeletingNotification] = useState(null);
    const [notificationError, setNotificationError] = useState("");
    const [notificationMessage, setNotificationMessage] = useState("");

    // GENERAL MESSAGE STATES
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    // LOGOUT
    const handleLogout = () => {
        if (!window.confirm("Do you want to logout?")) {
            return;
        }
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

    // DATE FORMATTING
    const formatDate = (value) => {
        if (!value) return "Not available";

        const dateValue = String(value).slice(0, 10);
        const parts = dateValue.split("-");

        if (parts.length !== 3) return dateValue;

        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    };

    const formatRegistrationDate = (value) => {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatNotificationDate = (value) => {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // FETCH BORROWING REQUESTS
    const fetchRequests = useCallback(async () => {
        try {
            setLoading(true);

            const response = await API.get("/borrow/all");

            const data = Array.isArray(response.data)
                ? response.data
                : response.data?.requests || [];

            setRequests(data);

        } catch (error) {
            console.error("Fetch requests error:", error);

            setMessage(
                error.response?.data?.message ||
                "Unable to load borrowing requests."
            );

            setMessageType("error");

        } finally {
            setLoading(false);
        }
    }, []);

    // FETCH REGISTERED STUDENTS
    const fetchUsers = useCallback(async () => {
        try {
            setUsersLoading(true);
            setUsersError("");

            const response = await API.get("/admin/users");

            setStudents(response.data?.users || []);

        } catch (error) {
            console.error("Fetch users error:", error);

            setUsersError(
                error.response?.data?.message ||
                "Unable to load registered students."
            );

        } finally {
            setUsersLoading(false);
        }
    }, []);

    // FETCH ALL RESOURCES
    const fetchResources = useCallback(async () => {
        try {
            setResourcesLoading(true);
            setResourceError("");

            const response = await API.get("/resources/admin/all");

            setResources(response.data?.resources || []);

        } catch (error) {
            console.error("Fetch resources error:", error);

            setResourceError(
                error.response?.data?.message ||
                "Unable to load resources."
            );

        } finally {
            setResourcesLoading(false);
        }
    }, []);

    // FETCH ALL LOANS
    const fetchLoans = useCallback(async () => {
        try {
            setLoansLoading(true);
            setLoansError("");

            const response = await API.get("/loans/admin/all");

            setLoans(
                Array.isArray(response.data)
                    ? response.data
                    : response.data?.loans || []
            );
        } catch (error) {
            console.error("Fetch loans error:", error);

            setLoansError(
                error.response?.data?.message ||
                "Unable to load loans."
            );
        } finally {
            setLoansLoading(false);
        }
    }, []);

    // FETCH ALL RETURNS
    const fetchReturns = useCallback(async () => {
        try {
            setReturnsLoading(true);
            setReturnsError("");

            const response = await API.get("/returns/admin/all");

            setReturns(response.data?.returns || []);
        } catch (error) {
            console.error("Fetch returns error:", error);

            setReturnsError(
                error.response?.data?.message ||
                "Unable to load returns."
            );
        } finally {
            setReturnsLoading(false);
        }
    }, []);


    // FETCH ALL FINES
    const fetchFines = useCallback(async () => {
        try {
            setFinesLoading(true);
            setFinesError("");

            const response = await API.get("/fines/admin/all");

            setFines(response.data?.fines || []);
        } catch (error) {
            console.error("Fetch fines error:", error);

            setFinesError(
                error.response?.data?.message ||
                "Unable to load fines."
            );
        } finally {
            setFinesLoading(false);
        }
    }, []);

    // FETCH ALL PAYMENTS
    const fetchPayments = useCallback(async () => {
        try {
            setPaymentsLoading(true);
            setPaymentsError("");

            const response = await API.get("/payments/admin/all");

            setPayments(response.data?.payments || []);
            setRentalPayments(response.data?.rental_payments || []);
        } catch (error) {
            console.error("Fetch payments error:", error);

            setPaymentsError(
                error.response?.data?.message ||
                "Unable to load payments."
            );
        } finally {
            setPaymentsLoading(false);
        }
    }, []);

    // FETCH NOTIFICATIONS
    const fetchNotifications = useCallback(async () => {
        try {
            setNotificationsLoading(true);
            setNotificationError("");

            const response = await API.get(
                "/notifications/admin/all"
            );

            setNotifications(
                response.data?.notifications || []
            );

        } catch (error) {
            console.error("Fetch notifications error:", error);

            setNotificationError(
                error.response?.data?.message ||
                "Unable to load notifications."
            );

        } finally {
            setNotificationsLoading(false);
        }
    }, []);

    const fetchAdminInbox = useCallback(async () => {
        try {
            setAdminInboxLoading(true);
            const response = await API.get("/notifications/admin/inbox");
            setAdminInbox(response.data?.notifications || []);
        } catch (error) {
            console.error("Fetch admin inbox error:", error);
        } finally {
            setAdminInboxLoading(false);
        }
    }, []);

    const markAdminAlertRead = async (notificationId) => {
        try {
            await API.put(`/notifications/${notificationId}/read`);
            setAdminInbox((prev) =>
                prev.map((item) =>
                    item.notification_id === notificationId
                        ? { ...item, is_read: 1 }
                        : item
                )
            );
        } catch (error) {
            console.error("Mark admin alert read error:", error);
        }
    };

    // LOAD DASHBOARD DATA
    useEffect(() => {
        fetchRequests();
        fetchUsers();
        fetchResources();
        fetchNotifications();
        fetchAdminInbox();
        fetchLoans();
        fetchReturns();
        fetchFines();
        fetchPayments();
    }, [
        fetchRequests,
        fetchUsers,
        fetchResources,
        fetchNotifications,
        fetchAdminInbox,
        fetchLoans,
        fetchReturns,
        fetchFines,
        fetchPayments
    ]);

    // APPROVE OR REJECT BORROW REQUEST
    const handleRequest = async (requestId, action) => {
        if (processing !== null) return;

        const actionName =
            action === "approve" ? "approved" : "rejected";

        try {
            setProcessing(requestId);
            setMessage("");
            setMessageType("");

            const response = await API.put(
                `/borrow/${requestId}/${action}`
            );

            setMessage(
                response.data?.message ||
                `Request successfully ${actionName}.`
            );

            setMessageType("success");

            await Promise.all([
                fetchRequests(),
                fetchResources(),
                fetchLoans(),
                fetchNotifications()
            ]);

        } catch (error) {
            console.error("Request action error:", error);

            setMessage(
                error.response?.data?.message ||
                `Unable to ${action} request.`
            );

            setMessageType("error");

        } finally {
            setProcessing(null);
        }
    };

    // CONFIRM / APPROVE RENTAL PAYMENT
    const handleConfirmRentalPayment = async (request) => {
        if (processing !== null) return;
        const confirmed = window.confirm(
            `Approve rental payment of ₹${Number(request.total_rental_amount || 0).toFixed(2)} for Request #${request.request_id}?`
        );
        if (!confirmed) return;

        try {
            setProcessing(request.request_id);
            setMessage("");
            setMessageType("");
            setPaymentActionMessage("");
            setPaymentsError("");

            const response = await API.put(
                `/borrow/${request.request_id}/confirm-payment`,
                {}
            );

            const msg = response.data?.message || "Rental payment approved.";
            setMessage(msg);
            setMessageType("success");
            setPaymentActionMessage(msg);

            await Promise.all([
                fetchRequests(),
                fetchLoans(),
                fetchPayments(),
                fetchNotifications(),
                fetchAdminInbox()
            ]);
        } catch (error) {
            const errMsg =
                error.response?.data?.message ||
                "Unable to approve rental payment.";
            setMessage(errMsg);
            setMessageType("error");
            setPaymentsError(errMsg);
        } finally {
            setProcessing(null);
        }
    };

    // REJECT RENTAL PAYMENT
    const handleRejectRentalPayment = async (request) => {
        if (processing !== null) return;
        const reason = window.prompt(
            `Optional reason for rejecting rental payment of ₹${Number(request.total_rental_amount || 0).toFixed(2)} (Request #${request.request_id}):`,
            ""
        );
        if (reason === null) return;

        try {
            setProcessing(request.request_id);
            setMessage("");
            setMessageType("");
            setPaymentActionMessage("");
            setPaymentsError("");

            const response = await API.put(
                `/borrow/${request.request_id}/reject-payment`,
                { remarks: reason.trim() }
            );

            const msg = response.data?.message || "Rental payment rejected.";
            setMessage(msg);
            setMessageType("success");
            setPaymentActionMessage(msg);

            await Promise.all([
                fetchRequests(),
                fetchLoans(),
                fetchPayments(),
                fetchNotifications(),
                fetchAdminInbox()
            ]);
        } catch (error) {
            const errMsg =
                error.response?.data?.message ||
                "Unable to reject rental payment.";
            setMessage(errMsg);
            setMessageType("error");
            setPaymentsError(errMsg);
        } finally {
            setProcessing(null);
        }
    };

    // SEARCH STUDENTS
    const filteredUsers = students.filter((student) => {
        const search = userSearch.toLowerCase().trim();

        if (!search) return true;

        return (
            (student.full_name || "").toLowerCase().includes(search) ||
            (student.email || "").toLowerCase().includes(search) ||
            (student.department || "").toLowerCase().includes(search)
        );
    });

    // EDIT RESOURCE
    const startEditingResource = (resource) => {
        setEditingResource(resource.resource_id);

        setResourceForm({
            resource_name: resource.resource_name || "",
            description: resource.description || "",
            category_id: resource.category_id ?? "",
            condition_status: resource.condition_status || "Good",
            rental_price: resource.rental_price ?? "0",
            market_value: resource.market_value ?? "0",
            availability_status: resource.availability_status || "Available",
            resource_image: resource.resource_image || ""
        });

        setResourceMessage("");
        setResourceError("");
    };

    const cancelEditingResource = () => {
        setEditingResource(null);
        setResourceMessage("");
    };

    // SAVE RESOURCE CHANGES
    const handleSaveResource = async (resourceId) => {
        if (!resourceForm.resource_name.trim()) {
            setResourceError("Resource name cannot be empty.");
            return;
        }

        if (
            resourceForm.rental_price === "" ||
            Number(resourceForm.rental_price) < 0 ||
            !Number.isFinite(Number(resourceForm.rental_price))
        ) {
            setResourceError("Please enter a valid rental price.");
            return;
        }

        if (
            resourceForm.market_value === "" ||
            Number(resourceForm.market_value) < 0 ||
            !Number.isFinite(Number(resourceForm.market_value))
        ) {
            setResourceError("Please enter a valid market value.");
            return;
        }

        if (
            resourceForm.category_id === "" ||
            Number(resourceForm.category_id) < 1
        ) {
            setResourceError("Please enter a valid category ID.");
            return;
        }

        try {
            setSavingResource(true);
            setResourceMessage("");
            setResourceError("");

            await API.put(`/resources/${resourceId}`, {
                resource_name: resourceForm.resource_name.trim(),
                description: resourceForm.description,
                category_id: Number(resourceForm.category_id),
                condition_status: resourceForm.condition_status,
                rental_price: Number(resourceForm.rental_price),
                market_value: Number(resourceForm.market_value),
                availability_status: resourceForm.availability_status,
                resource_image: resourceForm.resource_image.trim()
            });

            setResourceMessage("Resource updated successfully!");
            setEditingResource(null);

            await fetchResources();

        } catch (error) {
            console.error("Update resource error:", error);

            setResourceError(
                error.response?.data?.message ||
                "Unable to update resource."
            );

        } finally {
            setSavingResource(false);
        }
    };

    // APPROVE OR REJECT USER ITEM LISTING
    const handleListingApproval = async (resource, action) => {
        if (processingListing !== null) return;

        let adminRemarks = "";
        if (action === "reject") {
            const input = window.prompt(
                `Optional reason for rejecting "${resource.resource_name}":`,
                ""
            );
            if (input === null) return;
            adminRemarks = input.trim();
        }

        try {
            setProcessingListing(resource.resource_id);
            setResourceMessage("");
            setResourceError("");

            const response = await API.put(
                `/resources/admin/${resource.resource_id}/${action}`,
                { admin_remarks: adminRemarks }
            );

            setResourceMessage(
                response.data?.message ||
                `Listing ${action === "approve" ? "approved" : "rejected"}.`
            );

            await Promise.all([
                fetchResources(),
                fetchNotifications()
            ]);
        } catch (error) {
            console.error("Listing approval error:", error);
            setResourceError(
                error.response?.data?.message ||
                `Unable to ${action} item listing.`
            );
        } finally {
            setProcessingListing(null);
        }
    };

    // SEARCH AND FILTER RESOURCES
    const filteredResources = resources.filter((resource) => {
        const search = resourceSearch.toLowerCase().trim();

        const matchesSearch =
            !search ||
            (resource.resource_name || "").toLowerCase().includes(search) ||
            (resource.owner_name || "").toLowerCase().includes(search) ||
            (resource.category_name || "").toLowerCase().includes(search);

        const matchesStatus =
            resourceFilter === "All" ||
            resource.availability_status === resourceFilter;

        const matchesApproval =
            approvalFilter === "All" ||
            (resource.approval_status || "Approved") === approvalFilter;

        return matchesSearch && matchesStatus && matchesApproval;
    });

    // RECORD RESOURCE RETURN
    const handleRecordReturn = async (loanId) => {
        const confirmed = window.confirm(
            `Are you sure you want to record the return of Loan #${loanId}?`
        );

        if (!confirmed) return;

        try {
            setReturningLoanId(loanId);
            setReturnMessage("");

            const response = await API.post(`/returns/${loanId}`, {
                resource_condition: returnCondition,
                remarks: returnRemarks
            });

            setReturnMessage(
                `${response.data.message} Late days: ${response.data.late_days}. Fine: ₹${Number(response.data.fine_amount).toFixed(2)}`
            );

            setReturnCondition("Good");
            setReturnRemarks("");

            await Promise.all([
                fetchLoans(),
                fetchReturns(),
                fetchResources(),
                fetchNotifications()
            ]);

        } catch (error) {
            console.error("Record return error:", error);

            setReturnMessage(
                error.response?.data?.message ||
                "Unable to record return."
            );

        } finally {
            setReturningLoanId(null);
        }
    };

    // UPDATE PAYMENT STATUS
    const handleUpdatePaymentStatus = async (paymentId, newStatus) => {
        const confirmed = window.confirm(
            newStatus === "Successful"
                ? "Have you independently verified that this payment was received?"
                : "Are you sure you want to mark this payment as failed?"
        );

        if (!confirmed) return;

        try {
            setUpdatingPayment(paymentId);
            setPaymentsError("");

            const response = await API.put(
                `/payments/${paymentId}/status`,
                { payment_status: newStatus }
            );

            await Promise.all([
                fetchPayments(),
                fetchFines()
            ]);

            alert(response.data?.message || "Payment status updated.");

        } catch (error) {
            console.error("Update payment error:", error);

            setPaymentsError(
                error.response?.data?.message ||
                "Unable to update payment status."
            );
        } finally {
            setUpdatingPayment(null);
        }
    };

    // DELETE NOTIFICATION
    const handleDeleteNotification = async (notificationId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this notification?"
        );

        if (!confirmed) return;

        try {
            setDeletingNotification(notificationId);
            setNotificationError("");
            setNotificationMessage("");

            const response = await API.delete(
                `/notifications/admin/${notificationId}`
            );

            setNotificationMessage(
                response.data?.message ||
                "Notification deleted successfully."
            );

            await fetchNotifications();

        } catch (error) {
            console.error("Delete notification error:", error);

            setNotificationError(
                error.response?.data?.message ||
                "Unable to delete notification."
            );

        } finally {
            setDeletingNotification(null);
        }
    };

    // SEARCH AND FILTER NOTIFICATIONS
    const filteredNotifications = notifications.filter((notification) => {
        const search = notificationSearch.toLowerCase().trim();

        const matchesSearch =
            !search ||
            (notification.full_name || "").toLowerCase().includes(search) ||
            (notification.email || "").toLowerCase().includes(search) ||
            (notification.message || "").toLowerCase().includes(search);

        const matchesFilter =
            notificationFilter === "All" ||
            (
                notificationFilter === "Read" &&
                Number(notification.is_read) === 1
            ) ||
            (
                notificationFilter === "Unread" &&
                Number(notification.is_read) === 0
            );

        return matchesSearch && matchesFilter;
    });

    // NOTIFICATION COUNTS
    const unreadNotifications = notifications.filter(
        notification => Number(notification.is_read) === 0
    );

    const readNotifications = notifications.filter(
        notification => Number(notification.is_read) === 1
    );

    // BORROW REQUEST COUNTS
    const pendingRequests = requests.filter(
        request => request.request_status === "Pending"
    );

    const approvedRequests = requests.filter(
        request => request.request_status === "Approved"
    );

    const rejectedRequests = requests.filter(
        request => request.request_status === "Rejected"
    );

    const pendingListings = resources.filter(
        resource => resource.approval_status === "Pending"
    );

    const unreadAdminAlerts = adminInbox.filter(
        alert => Number(alert.is_read) === 0
    );

    const pendingRentalPayments = rentalPayments.filter(
        p => p.payment_status === "Pending"
    );

    const pendingFinePayments = payments.filter(
        p => p.payment_status === "Pending"
    );

    const totalPendingPayments =
        pendingRentalPayments.length + pendingFinePayments.length;

    return (
        <div className="dashboard-container">

            {/* SIDEBAR */}
            <aside className="sidebar">

                <div className="sidebar-brand">
                    <h2>
                        <BookOpen size={23} />
                        ShareSpace
                    </h2>
                </div>

                <nav className="sidebar-nav">
                    <a href="#overview">
                        <ShieldCheck size={18} />
                        Overview
                    </a>

                    <a href="#admin-alerts">
                        <Bell size={18} />
                        Admin Alerts
                        {unreadAdminAlerts.length > 0 && (
                            <span className="notification-nav-count">
                                {unreadAdminAlerts.length}
                            </span>
                        )}
                    </a>

                    <a href="#users">
                        <Users size={18} />
                        Manage Users
                    </a>

                    <a href="#resources">
                        <BookOpen size={18} />
                        Manage Resources
                        {pendingListings.length > 0 && (
                            <span className="notification-nav-count">
                                {pendingListings.length}
                            </span>
                        )}
                    </a>

                    <a href="#requests">
                        <ClipboardList size={18} />
                        Borrow Requests
                    </a>

                    <a href="#loans">
                        <BookOpen size={18} />
                        Manage Loans
                    </a>

                    <a href="#returns">
                        <RotateCcw size={18} />
                        Manage Returns
                    </a>

                    <a href="#notifications">
                        <Bell size={18} />
                        Notifications

                        {unreadNotifications.length > 0 && (
                            <span className="notification-nav-count">
                                {unreadNotifications.length}
                            </span>
                        )}
                    </a>
                    <a href="#fines">
                        <ClipboardList size={18} />
                        Manage Fines
                    </a>

                    <a href="#payments">
                        <CreditCard size={18} />
                        Manage Payments
                        {totalPendingPayments > 0 && (
                            <span className="notification-nav-count">
                                {totalPendingPayments}
                            </span>
                        )}
                    </a>
                </nav>

                <div className="sidebar-bottom">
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
                            ADMIN PORTAL
                        </span>

                        <h1>Administrator Dashboard</h1>

                        <p>
                            Welcome back, {user.full_name || "Admin"}!
                        </p>
                    </div>

                    <div className="user-avatar">
                        <ShieldCheck size={25} />
                    </div>
                </header>

                {/* DASHBOARD CARDS */}
                <section className="dashboard-cards">

                    <div className="dashboard-card">
                        <Users size={28} />
                        <h3>Registered Students</h3>
                        <h2>{students.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <BookOpen size={28} />
                        <h3>Total Resources</h3>
                        <h2>{resources.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <Package size={28} />
                        <h3>Pending Item Approvals</h3>
                        <h2>{pendingListings.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <Clock size={28} />
                        <h3>Pending Requests</h3>
                        <h2>{pendingRequests.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <CheckCircle size={28} />
                        <h3>Approved Requests</h3>
                        <h2>{approvedRequests.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <CreditCard size={28} />
                        <h3>Pending Payments</h3>
                        <h2>{totalPendingPayments}</h2>
                    </div>

                    <div className="dashboard-card">
                        <Bell size={28} />
                        <h3>Unread Admin Alerts</h3>
                        <h2>{unreadAdminAlerts.length}</h2>
                    </div>

                </section>

                {/* ADMIN ACTIVITY & PAYMENT ALERTS */}
                <section className="requests-section" id="admin-alerts">
                    <div className="section-heading">
                        <div>
                            <h2>Admin Activity &amp; Payment Alerts</h2>
                            <p>Real-time updates for all new item listings, borrow requests, payments, and returns.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchAdminInbox}
                            disabled={adminInboxLoading}
                        >
                            <RefreshCw size={17} className={adminInboxLoading ? "spin" : ""} />
                            {adminInboxLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    {adminInboxLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading admin alerts...</p>
                        </div>
                    ) : adminInbox.length === 0 ? (
                        <div className="empty-state">
                            <Bell size={40} />
                            <h3>No New Alerts Yet</h3>
                            <p>All student item submissions, borrow requests, and payments will appear here.</p>
                        </div>
                    ) : (
                        <div className="requests-table-container">
                            <table className="requests-table">
                                <thead>
                                    <tr>
                                        <th>Alert</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {adminInbox.slice(0, 15).map((alert) => (
                                        <tr key={alert.notification_id}>
                                            <td>{alert.message}</td>
                                            <td>{formatNotificationDate(alert.created_at)}</td>
                                            <td>
                                                <span
                                                    className={`status-badge ${Number(alert.is_read) === 1
                                                        ? "approved"
                                                        : "pending"
                                                        }`}
                                                >
                                                    {Number(alert.is_read) === 1 ? "Read" : "Unread"}
                                                </span>
                                            </td>
                                            <td>
                                                {Number(alert.is_read) === 0 ? (
                                                    <button
                                                        className="approve-btn"
                                                        onClick={() => markAdminAlertRead(alert.notification_id)}
                                                    >
                                                        Mark Read
                                                    </button>
                                                ) : (
                                                    <span className="completed-label">Acknowledged</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* OVERVIEW */}
                <section className="dashboard-content" id="overview">

                    <h2>Administration Overview</h2>

                    <p>
                        Manage ShareSpace resources, users,
                        borrowing requests and platform activities.
                    </p>

                    <div className="admin-overview-stats">
                        <div>
                            <Clock size={20} />
                            <span>Pending: {pendingRequests.length}</span>
                        </div>

                        <div>
                            <CheckCircle size={20} />
                            <span>Approved: {approvedRequests.length}</span>
                        </div>

                        <div>
                            <XCircle size={20} />
                            <span>Rejected: {rejectedRequests.length}</span>
                        </div>
                    </div>

                </section>

                {/* MANAGE USERS */}
                <section className="users-section" id="users">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Users</h2>
                            <p>View and search registered students.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchUsers}
                            disabled={usersLoading}
                        >
                            <RefreshCw
                                size={17}
                                className={usersLoading ? "spin" : ""}
                            />
                            {usersLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    <div className="users-count">
                        <Users size={22} />
                        <div>
                            <strong>{students.length}</strong>
                            <span>Registered Students</span>
                        </div>
                    </div>

                    <div className="users-search">
                        <Search size={19} />
                        <input
                            type="text"
                            placeholder="Search by name, email or department..."
                            value={userSearch}
                            onChange={(event) =>
                                setUserSearch(event.target.value)
                            }
                        />
                    </div>

                    {usersError && (
                        <div className="message-box error">
                            {usersError}
                        </div>
                    )}

                    {usersLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading registered students...</p>
                        </div>
                    ) : students.length === 0 ? (
                        <div className="empty-state">
                            <Users size={45} />
                            <h3>No Registered Students</h3>
                            <p>Registered student accounts will appear here.</p>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="empty-state">
                            <Search size={40} />
                            <h3>No Students Found</h3>
                            <p>Try searching with another name or email.</p>
                        </div>
                    ) : (
                        <div className="users-table-container">
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Department</th>
                                        <th>Registered On</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredUsers.map(student => (
                                        <tr key={student.user_id}>
                                            <td>
                                                <div className="student-name">
                                                    <div className="student-avatar">
                                                        {student.full_name
                                                            ? student.full_name.charAt(0).toUpperCase()
                                                            : "S"}
                                                    </div>

                                                    <div>
                                                        <strong>{student.full_name}</strong>
                                                        <small>ID: #{student.user_id}</small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="user-detail">
                                                    <Mail size={15} />
                                                    {student.email}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="user-detail">
                                                    <Phone size={15} />
                                                    {student.phone || "Not provided"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="department-label">
                                                    <Building2 size={14} />
                                                    {student.department || "Not specified"}
                                                </span>
                                            </td>

                                            <td>
                                                {formatRegistrationDate(student.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <p className="users-results-count">
                        Showing {filteredUsers.length} of {students.length} students
                    </p>

                </section>

                {/* MANAGE RESOURCES */}
                <section className="resources-section" id="resources">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Resources</h2>
                            <p>
                                View, search, update resource images and manage rental prices.
                            </p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchResources}
                            disabled={resourcesLoading}
                        >
                            <RefreshCw
                                size={17}
                                className={resourcesLoading ? "spin" : ""}
                            />
                            {resourcesLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    <div className="resource-summary">
                        <Package size={24} />
                        <div>
                            <strong>{resources.length}</strong>
                            <span>Total Resources ({pendingListings.length} Pending Approval)</span>
                        </div>
                    </div>

                    {/* RESOURCE SEARCH AND FILTER */}
                    <div className="resource-controls">
                        <div className="users-search">
                            <Search size={19} />
                            <input
                                type="text"
                                placeholder="Search by resource, owner or category..."
                                value={resourceSearch}
                                onChange={(event) =>
                                    setResourceSearch(event.target.value)
                                }
                            />
                        </div>

                        <div className="resource-filter">
                            <Filter size={18} />
                            <select
                                value={approvalFilter}
                                onChange={(event) =>
                                    setApprovalFilter(event.target.value)
                                }
                            >
                                <option value="All">All Approvals</option>
                                <option value="Pending">Pending Approval</option>
                                <option value="Approved">Approved</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                        </div>

                        <div className="resource-filter">
                            <Filter size={18} />
                            <select
                                value={resourceFilter}
                                onChange={(event) =>
                                    setResourceFilter(event.target.value)
                                }
                            >
                                <option value="All">All Statuses</option>
                                <option value="Available">Available</option>
                                <option value="Borrowed">Borrowed</option>
                                <option value="Unavailable">Unavailable</option>
                            </select>
                        </div>
                    </div>

                    {resourceMessage && (
                        <div className="message-box success" role="status">
                            {resourceMessage}
                        </div>
                    )}

                    {resourceError && (
                        <div className="message-box error" role="alert">
                            {resourceError}
                        </div>
                    )}

                    {resourcesLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading resources...</p>
                        </div>
                    ) : resources.length === 0 ? (
                        <div className="empty-state">
                            <BookOpen size={45} />
                            <h3>No Resources Found</h3>
                            <p>Shared resources will appear here.</p>
                        </div>
                    ) : filteredResources.length === 0 ? (
                        <div className="empty-state">
                            <Search size={40} />
                            <h3>No Matching Resources</h3>
                            <p>Try another search or availability filter.</p>
                        </div>
                    ) : (
                        <div className="resources-grid">

                            {filteredResources.map(resource => (
                                <article
                                    className="resource-admin-card"
                                    key={resource.resource_id}
                                >

                                    {editingResource === resource.resource_id ? (
                                        <div className="resource-edit-form">

                                            <h3>
                                                Edit Resource #{resource.resource_id}
                                            </h3>

                                            <div className="resource-edit-preview">
                                                <img
                                                    src={getResourceImage(resourceForm.resource_image)}
                                                    alt="Resource preview"
                                                    onError={(event) => {
                                                        event.currentTarget.src =
                                                            "https://placehold.co/600x400?text=No+Image";
                                                    }}
                                                />
                                            </div>

                                            <label>Resource Name</label>
                                            <input
                                                type="text"
                                                value={resourceForm.resource_name}
                                                onChange={(event) =>
                                                    setResourceForm({
                                                        ...resourceForm,
                                                        resource_name: event.target.value
                                                    })
                                                }
                                            />

                                            <label>Image URL or Image Path</label>
                                            <input
                                                type="text"
                                                placeholder="Enter image URL or uploads/image.jpg"
                                                value={resourceForm.resource_image}
                                                onChange={(event) =>
                                                    setResourceForm({
                                                        ...resourceForm,
                                                        resource_image: event.target.value
                                                    })
                                                }
                                            />

                                            <label>Description</label>
                                            <textarea
                                                value={resourceForm.description}
                                                onChange={(event) =>
                                                    setResourceForm({
                                                        ...resourceForm,
                                                        description: event.target.value
                                                    })
                                                }
                                            />

                                            <div className="resource-form-grid">
                                                <div>
                                                    <label>Category ID</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={resourceForm.category_id}
                                                        onChange={(event) =>
                                                            setResourceForm({
                                                                ...resourceForm,
                                                                category_id: event.target.value
                                                            })
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <label>Condition</label>
                                                    <select
                                                        value={resourceForm.condition_status}
                                                        onChange={(event) =>
                                                            setResourceForm({
                                                                ...resourceForm,
                                                                condition_status: event.target.value
                                                            })
                                                        }
                                                    >
                                                        <option value="New">New</option>
                                                        <option value="Good">Good</option>
                                                        <option value="Fair">Fair</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label>Rental Price Per Day (₹)</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={resourceForm.rental_price}
                                                        onChange={(event) =>
                                                            setResourceForm({
                                                                ...resourceForm,
                                                                rental_price: event.target.value
                                                            })
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <label>Estimated Market Value (₹)</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={resourceForm.market_value}
                                                        onChange={(event) =>
                                                            setResourceForm({
                                                                ...resourceForm,
                                                                market_value: event.target.value
                                                            })
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <label>Availability</label>
                                                    <select
                                                        value={resourceForm.availability_status}
                                                        onChange={(event) =>
                                                            setResourceForm({
                                                                ...resourceForm,
                                                                availability_status: event.target.value
                                                            })
                                                        }
                                                    >
                                                        <option value="Available">Available</option>
                                                        <option value="Borrowed">Borrowed</option>
                                                        <option value="Unavailable">Unavailable</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="resource-edit-actions">
                                                <button
                                                    className="approve-btn"
                                                    disabled={savingResource}
                                                    onClick={() =>
                                                        handleSaveResource(resource.resource_id)
                                                    }
                                                >
                                                    <Save size={16} />
                                                    {savingResource
                                                        ? "Saving..."
                                                        : "Save Changes"}
                                                </button>

                                                <button
                                                    className="reject-btn"
                                                    disabled={savingResource}
                                                    onClick={cancelEditingResource}
                                                >
                                                    <X size={16} />
                                                    Cancel
                                                </button>
                                            </div>

                                        </div>
                                    ) : (
                                        <>
                                            {/* RESOURCE IMAGE */}
                                            <div className="resource-image-wrapper">
                                                <img
                                                    src={getResourceImage(resource.resource_image)}
                                                    alt={resource.resource_name || "Resource"}
                                                    className="resource-image"
                                                    loading="lazy"
                                                    onError={(event) => {
                                                        event.currentTarget.src =
                                                            "https://placehold.co/600x400?text=No+Image";
                                                    }}
                                                />

                                                <span
                                                    className={`status-badge approval-badge ${String(
                                                        resource.approval_status || "Approved"
                                                    ).toLowerCase()}`}
                                                >
                                                    {resource.approval_status === "Pending"
                                                        ? "Pending Approval"
                                                        : resource.approval_status || "Approved"}
                                                </span>

                                                <span
                                                    className={`status-badge ${String(
                                                        resource.availability_status || ""
                                                    ).toLowerCase()}`}
                                                >
                                                    {resource.availability_status || "Unknown"}
                                                </span>
                                            </div>

                                            {/* RESOURCE DETAILS */}
                                            <div className="resource-card-content">

                                                <div className="resource-card-title">
                                                    <span className="resource-id">
                                                        RESOURCE #{resource.resource_id}
                                                    </span>

                                                    <h3>{resource.resource_name}</h3>
                                                </div>

                                                <p className="resource-description">
                                                    {resource.description ||
                                                        "No description provided."}
                                                </p>

                                                <div className="resource-details-grid">
                                                    <div>
                                                        <span>Category</span>
                                                        <strong>
                                                            {resource.category_name || "Not specified"}
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Owner</span>
                                                        <strong>
                                                            {resource.owner_name || "Unknown"}
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Condition</span>
                                                        <strong>
                                                            {resource.condition_status || "Not specified"}
                                                        </strong>
                                                    </div>
                                                </div>

                                                {/* RENTAL PRICE */}
                                                <div className="resource-price-box">
                                                    <div>
                                                        <span>Rental Price (Per Day)</span>
                                                        <strong>
                                                            ₹{Number(
                                                                resource.rental_price || 0
                                                            ).toFixed(2)} / day
                                                        </strong>
                                                    </div>

                                                    <span className="price-label">
                                                        {Number(resource.rental_price || 0) === 0
                                                            ? "FREE"
                                                            : "PER DAY"}
                                                    </span>
                                                </div>

                                                <div className="resource-card-footer">
                                                    <span className="resource-owner-email">
                                                        <Mail size={15} />
                                                        {resource.owner_email || "No owner email"}
                                                    </span>

                                                    {resource.admin_remarks && (
                                                        <span className="resource-admin-remarks">
                                                            Admin note: {resource.admin_remarks}
                                                        </span>
                                                    )}

                                                    {resource.approval_status !== "Approved" && (
                                                        <div className="action-buttons">
                                                            <button
                                                                className="approve-btn"
                                                                disabled={processingListing !== null}
                                                                onClick={() =>
                                                                    handleListingApproval(resource, "approve")
                                                                }
                                                            >
                                                                <CheckCircle size={16} />
                                                                {processingListing === resource.resource_id
                                                                    ? "Processing..."
                                                                    : "Approve & Publish"}
                                                            </button>

                                                            {resource.approval_status === "Pending" && (
                                                                <button
                                                                    className="reject-btn"
                                                                    disabled={processingListing !== null}
                                                                    onClick={() =>
                                                                        handleListingApproval(resource, "reject")
                                                                    }
                                                                >
                                                                    <XCircle size={16} />
                                                                    Reject
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}

                                                    <button
                                                        className="edit-resource-btn"
                                                        onClick={() =>
                                                            startEditingResource(resource)
                                                        }
                                                    >
                                                        <Pencil size={16} />
                                                        Edit Resource
                                                    </button>
                                                </div>

                                            </div>
                                        </>
                                    )}

                                </article>
                            ))}

                        </div>
                    )}

                    <p className="users-results-count">
                        Showing {filteredResources.length} of {resources.length} resources
                    </p>

                </section>


                {/* MANAGE LOANS */}
                <section className="requests-section" id="loans">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Loans</h2>
                            <p>View student loans and record returned resources.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchLoans}
                            disabled={loansLoading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>
                    </div>

                    <div className="request-summary">
                        <div>
                            <BookOpen size={20} />
                            <span>Total Loans: {loans.length}</span>
                        </div>

                        <div>
                            <Clock size={20} />
                            <span>
                                Active: {loans.filter(l => l.loan_status === "Active").length}
                            </span>
                        </div>

                        <div>
                            <CheckCircle size={20} />
                            <span>
                                Returned: {loans.filter(l => l.loan_status === "Returned").length}
                            </span>
                        </div>
                    </div>

                    {loansError && (
                        <div className="message-box error">{loansError}</div>
                    )}

                    {returnMessage && (
                        <div className="message-box success">{returnMessage}</div>
                    )}

                    {loansLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading loans...</p>
                        </div>
                    ) : loans.length === 0 ? (
                        <div className="empty-state">
                            <BookOpen size={45} />
                            <h3>No Loans Found</h3>
                            <p>Approved borrowing requests will appear here.</p>
                        </div>
                    ) : (
                        <div className="requests-table-container">
                            <table className="requests-table">
                                <thead>
                                    <tr>
                                        <th>Loan ID</th>
                                        <th>Borrower</th>
                                        <th>Item Owner</th>
                                        <th>Resource</th>
                                        <th>Issue Date</th>
                                        <th>Due Date</th>
                                        <th>Total Rent</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loans.map(loan => (
                                        <tr key={loan.loan_id}>
                                            <td>#{loan.loan_id}</td>

                                            <td>
                                                {loan.borrower_name || "Unknown Student"}
                                            </td>

                                            <td>
                                                <strong>{loan.owner_name || "Unknown"}</strong>
                                                {loan.owner_email && (
                                                    <>
                                                        <br />
                                                        <small>{loan.owner_email}</small>
                                                    </>
                                                )}
                                            </td>

                                            <td>
                                                {loan.resource_name || "Unknown Resource"}
                                            </td>

                                            <td>{formatDate(loan.issue_date)}</td>

                                            <td>{formatDate(loan.due_date)}</td>

                                            <td>
                                                <strong>
                                                    ₹{Number(loan.total_rental_amount || 0).toFixed(2)}
                                                </strong>
                                                <br />
                                                <small>
                                                    {loan.rental_days || 1}d × ₹{Number(loan.daily_price ?? loan.daily_rental_price ?? 0).toFixed(2)} ({loan.payment_status || "Unpaid"})
                                                </small>
                                            </td>

                                            <td>
                                                <span className={`status-badge ${String(
                                                    loan.loan_status || ""
                                                ).toLowerCase()}`}>
                                                    {loan.loan_status}
                                                </span>
                                            </td>

                                            <td>
                                                {loan.loan_status === "Active" ||
                                                    loan.loan_status === "Overdue" ? (
                                                    <button
                                                        className="approve-btn"
                                                        disabled={returningLoanId !== null}
                                                        onClick={() => {
                                                            setReturningLoanId(loan.loan_id);
                                                            setReturnCondition("Good");
                                                            setReturnRemarks("");

                                                            const condition = window.prompt(
                                                                "Enter condition: Good, Damaged or Lost",
                                                                "Good"
                                                            );

                                                            if (condition === null) {
                                                                setReturningLoanId(null);
                                                                return;
                                                            }

                                                            const normalized = condition.trim();

                                                            if (!["Good", "Damaged", "Lost"].includes(normalized)) {
                                                                alert("Please enter Good, Damaged or Lost.");
                                                                setReturningLoanId(null);
                                                                return;
                                                            }

                                                            const remarks = window.prompt(
                                                                "Enter return remarks (optional):",
                                                                ""
                                                            );

                                                            if (remarks === null) {
                                                                setReturningLoanId(null);
                                                                return;
                                                            }

                                                            setReturnCondition(normalized);
                                                            setReturnRemarks(remarks);

                                                            // Submit using the selected values.
                                                            API.post(`/returns/${loan.loan_id}`, {
                                                                resource_condition: normalized,
                                                                remarks: remarks
                                                            })
                                                                .then(response => {
                                                                    setReturnMessage(
                                                                        response.data.message +
                                                                        ` Fine generated: ₹${Number(response.data.fine_amount).toFixed(2)}`
                                                                    );

                                                                    return Promise.all([
                                                                        fetchLoans(),
                                                                        fetchReturns(),
                                                                        fetchResources(),
                                                                        fetchNotifications()
                                                                    ]);
                                                                })
                                                                .catch(error => {
                                                                    setReturnMessage(
                                                                        error.response?.data?.message ||
                                                                        "Unable to record return."
                                                                    );
                                                                })
                                                                .finally(() => {
                                                                    setReturningLoanId(null);
                                                                });
                                                        }}
                                                    >
                                                        <RotateCcw size={16} />
                                                        {returningLoanId === loan.loan_id
                                                            ? "Processing..."
                                                            : "Record Return"}
                                                    </button>
                                                ) : (
                                                    <span className="completed-label">
                                                        Completed
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* MANAGE RETURNS */}
                <section className="requests-section" id="returns">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Returns</h2>
                            <p>View the history of returned resources.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchReturns}
                            disabled={returnsLoading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>
                    </div>

                    {returnsError && (
                        <div className="message-box error">{returnsError}</div>
                    )}

                    {returnsLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading return records...</p>
                        </div>
                    ) : returns.length === 0 ? (
                        <div className="empty-state">
                            <RotateCcw size={45} />
                            <h3>No Returns Recorded</h3>
                            <p>Recorded resource returns will appear here.</p>
                        </div>
                    ) : (
                        <div className="requests-table-container">
                            <table className="requests-table">
                                <thead>
                                    <tr>
                                        <th>Return ID</th>
                                        <th>Loan ID</th>
                                        <th>Borrower</th>
                                        <th>Item Owner</th>
                                        <th>Resource</th>
                                        <th>Return Date</th>
                                        <th>Condition</th>
                                        <th>Remarks</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {returns.map(item => (
                                        <tr key={item.return_id}>
                                            <td>#{item.return_id}</td>
                                            <td>#{item.loan_id}</td>
                                            <td>{item.borrower_name || "Unknown"}</td>
                                            <td>{item.owner_name || "Unknown"}</td>
                                            <td>{item.resource_name || "Unknown"}</td>
                                            <td>{formatDate(item.actual_return_date)}</td>
                                            <td>
                                                <span className={`status-badge ${item.resource_condition === "Good"
                                                    ? "approved"
                                                    : "rejected"
                                                    }`}>
                                                    {item.resource_condition}
                                                </span>
                                            </td>
                                            <td>{item.remarks || "No remarks"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* MANAGE FINES */}
                <section className="requests-section" id="fines">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Fines</h2>
                            <p>View student fines and their payment status.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchFines}
                            disabled={finesLoading}
                        >
                            <RefreshCw size={17} />
                            {finesLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    <div className="request-summary">
                        <div>
                            <ClipboardList size={20} />
                            <span>Total Fines: {fines.length}</span>
                        </div>

                        <div>
                            <Clock size={20} />
                            <span>
                                Pending: {fines.filter(f => f.payment_status === "Pending").length}
                            </span>
                        </div>

                        <div>
                            <CheckCircle size={20} />
                            <span>
                                Paid: {fines.filter(f => f.payment_status === "Paid").length}
                            </span>
                        </div>
                    </div>

                    {finesError && (
                        <div className="message-box error">{finesError}</div>
                    )}

                    {finesLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading fines...</p>
                        </div>
                    ) : fines.length === 0 ? (
                        <div className="empty-state">
                            <ClipboardList size={45} />
                            <h3>No Fines Found</h3>
                            <p>Fines generated for late returns will appear here.</p>
                        </div>
                    ) : (
                        <div className="requests-table-container">
                            <table className="requests-table">
                                <thead>
                                    <tr>
                                        <th>Fine ID</th>
                                        <th>Student</th>
                                        <th>Resource</th>
                                        <th>Loan ID</th>
                                        <th>Late Days</th>
                                        <th>Fine Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {fines.map(fine => (
                                        <tr key={fine.fine_id}>
                                            <td>#{fine.fine_id}</td>

                                            <td>
                                                <strong>{fine.full_name}</strong>
                                                <br />
                                                <small>{fine.email}</small>
                                            </td>

                                            <td>{fine.resource_name}</td>

                                            <td>#{fine.loan_id}</td>

                                            <td>{fine.late_days}</td>

                                            <td>
                                                <strong>
                                                    ₹{Number(fine.fine_amount).toFixed(2)}
                                                </strong>
                                            </td>

                                            <td>
                                                <span className={`status-badge ${fine.payment_status === "Paid"
                                                    ? "approved"
                                                    : "pending"
                                                    }`}>
                                                    {fine.payment_status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* MANAGE PAYMENTS */}

                <section className="requests-section" id="payments">

                    <div className="section-heading">
                        <div>
                            <h2>Manage Payments</h2>
                            <p>Approve or reject student rental payments and fine payments.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchPayments}
                            disabled={paymentsLoading}
                        >
                            <RefreshCw size={17} />
                            {paymentsLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    <div className="request-summary">
                        <div>
                            <CreditCard size={20} />
                            <span>Rental Payments: {rentalPayments.length}</span>
                        </div>

                        <div>
                            <Clock size={20} />
                            <span>
                                Pending Approval: {totalPendingPayments}
                            </span>
                        </div>

                        <div>
                            <CheckCircle size={20} />
                            <span>
                                Approved Rentals: {rentalPayments.filter(p => p.payment_status === "Paid").length}
                            </span>
                        </div>
                    </div>

                    <div className="message-box">
                        Note: All student payments require Administrator approval. Verify receipt of money independently before clicking Approve Payment.
                    </div>

                    {paymentActionMessage && (
                        <div className="message-box success">{paymentActionMessage}</div>
                    )}

                    {paymentsError && (
                        <div className="message-box error">{paymentsError}</div>
                    )}

                    {paymentsLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading payments...</p>
                        </div>
                    ) : (
                        <>
                            <h3 style={{ margin: "20px 0 12px" }}>Rental Payments</h3>
                            {rentalPayments.length === 0 ? (
                                <div className="empty-state">
                                    <CreditCard size={40} />
                                    <h3>No Rental Payments</h3>
                                    <p>Student rental payments will appear here for approval.</p>
                                </div>
                            ) : (
                                <div className="requests-table-container">
                                    <table className="requests-table">
                                        <thead>
                                            <tr>
                                                <th>Bill &amp; Request</th>
                                                <th>Borrower</th>
                                                <th>Item Owner</th>
                                                <th>Resource &amp; Days</th>
                                                <th>Total Amount</th>
                                                <th>Method &amp; Date</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rentalPayments.map((rp) => (
                                                <tr key={`rp-${rp.request_id}`}>
                                                    <td>
                                                        <strong>{rp.bill_number || `SS-BILL-${String(rp.request_id).padStart(5, "0")}`}</strong>
                                                        <br />
                                                        <small>Req #{rp.request_id} ({rp.request_status})</small>
                                                    </td>
                                                    <td>
                                                        <strong>{rp.borrower_name}</strong>
                                                        <br />
                                                        <small>{rp.borrower_email}</small>
                                                    </td>
                                                    <td>
                                                        <strong>{rp.owner_name}</strong>
                                                        <br />
                                                        <small>{rp.owner_email}</small>
                                                    </td>
                                                    <td>
                                                        <strong>{rp.resource_name}</strong>
                                                        <br />
                                                        <small>
                                                            {formatDate(rp.start_date)} to {formatDate(rp.end_date)} ({rp.rental_days}d × ₹{Number(rp.daily_price || 0).toFixed(2)})
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <strong>₹{Number(rp.total_rental_amount || 0).toFixed(2)}</strong>
                                                    </td>
                                                    <td>
                                                        {rp.payment_method || "Not selected"}
                                                        {rp.paid_at && (
                                                            <>
                                                                <br />
                                                                <small>{formatNotificationDate(rp.paid_at)}</small>
                                                            </>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span
                                                            className={`status-badge ${rp.payment_status === "Paid"
                                                                ? "approved"
                                                                : rp.payment_status === "Pending"
                                                                    ? "pending"
                                                                    : "rejected"
                                                                }`}
                                                        >
                                                            {rp.payment_status}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {rp.payment_status === "Pending" ? (
                                                            <div className="action-buttons">
                                                                <button
                                                                    className="approve-btn"
                                                                    disabled={processing !== null}
                                                                    onClick={() => handleConfirmRentalPayment(rp)}
                                                                >
                                                                    <CheckCircle size={15} />
                                                                    {processing === rp.request_id ? "Processing..." : "Approve"}
                                                                </button>
                                                                <button
                                                                    className="reject-btn"
                                                                    disabled={processing !== null}
                                                                    onClick={() => handleRejectRentalPayment(rp)}
                                                                >
                                                                    <XCircle size={15} />
                                                                    Reject
                                                                </button>
                                                            </div>
                                                        ) : rp.payment_status !== "Paid" &&
                                                            rp.request_status !== "Rejected" &&
                                                            rp.request_status !== "Cancelled" ? (
                                                            <button
                                                                className="approve-btn"
                                                                disabled={processing !== null}
                                                                onClick={() => handleConfirmRentalPayment(rp)}
                                                            >
                                                                <CheckCircle size={15} />
                                                                Approve Cash Paid
                                                            </button>
                                                        ) : (
                                                            <span className="completed-label">
                                                                {rp.payment_status === "Paid" ? "Approved" : "Closed"}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <h3 style={{ margin: "28px 0 12px" }}>Fine Payments</h3>
                            {payments.length === 0 ? (
                                <div className="empty-state">
                                    <CreditCard size={40} />
                                    <h3>No Fine Payment Records</h3>
                                    <p>Student fine payment records will appear here.</p>
                                </div>
                            ) : (
                                <div className="requests-table-container">
                                    <table className="requests-table">
                                        <thead>
                                            <tr>
                                                <th>Payment ID</th>
                                                <th>Student</th>
                                                <th>Resource</th>
                                                <th>Fine ID</th>
                                                <th>Amount</th>
                                                <th>Method</th>
                                                <th>Date</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {payments.map(payment => (
                                                <tr key={payment.payment_id}>
                                                    <td>#{payment.payment_id}</td>

                                                    <td>
                                                        <strong>{payment.full_name}</strong>
                                                        <br />
                                                        <small>{payment.email}</small>
                                                    </td>

                                                    <td>{payment.resource_name}</td>

                                                    <td>#{payment.fine_id}</td>

                                                    <td>
                                                        ₹{Number(payment.amount).toFixed(2)}
                                                    </td>

                                                    <td>{payment.payment_method || "Not specified"}</td>

                                                    <td>{formatNotificationDate(payment.payment_date)}</td>

                                                    <td>
                                                        <span className={`status-badge ${payment.payment_status === "Successful"
                                                                ? "approved"
                                                                : payment.payment_status === "Failed"
                                                                    ? "rejected"
                                                                    : "pending"
                                                            }`}>
                                                            {payment.payment_status}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {payment.payment_status === "Pending" ? (
                                                            <div className="action-buttons">
                                                                <button
                                                                    className="approve-btn"
                                                                    disabled={updatingPayment !== null}
                                                                    onClick={() =>
                                                                        handleUpdatePaymentStatus(
                                                                            payment.payment_id,
                                                                            "Successful"
                                                                        )
                                                                    }
                                                                >
                                                                    {updatingPayment === payment.payment_id
                                                                        ? "Updating..."
                                                                        : "Successful"}
                                                                </button>

                                                                <button
                                                                    className="reject-btn"
                                                                    disabled={updatingPayment !== null}
                                                                    onClick={() =>
                                                                        handleUpdatePaymentStatus(
                                                                            payment.payment_id,
                                                                            "Failed"
                                                                        )
                                                                    }
                                                                >
                                                                    Failed
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="completed-label">
                                                                Completed
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </section>

                {/* NOTIFICATIONS MANAGEMENT */}
                <section className="notifications-section" id="notifications">

                    <div className="section-heading">
                        <div>
                            <h2>Notifications Management</h2>
                            <p>View and manage notifications sent to students.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchNotifications}
                            disabled={notificationsLoading}
                        >
                            <RefreshCw
                                size={17}
                                className={notificationsLoading ? "spin" : ""}
                            />
                            {notificationsLoading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    <div className="notification-summary">
                        <div className="notification-stat">
                            <Bell size={22} />
                            <div>
                                <strong>{notifications.length}</strong>
                                <span>Total Notifications</span>
                            </div>
                        </div>

                        <div className="notification-stat">
                            <Mail size={22} />
                            <div>
                                <strong>{unreadNotifications.length}</strong>
                                <span>Unread</span>
                            </div>
                        </div>

                        <div className="notification-stat">
                            <CheckCircle size={22} />
                            <div>
                                <strong>{readNotifications.length}</strong>
                                <span>Read</span>
                            </div>
                        </div>
                    </div>

                    <div className="notification-controls">
                        <div className="users-search">
                            <Search size={19} />
                            <input
                                type="text"
                                placeholder="Search by student name, email or message..."
                                value={notificationSearch}
                                onChange={(event) =>
                                    setNotificationSearch(event.target.value)
                                }
                            />
                        </div>

                        <div className="resource-filter">
                            <Filter size={18} />
                            <select
                                value={notificationFilter}
                                onChange={(event) =>
                                    setNotificationFilter(event.target.value)
                                }
                            >
                                <option value="All">All Notifications</option>
                                <option value="Unread">Unread</option>
                                <option value="Read">Read</option>
                            </select>
                        </div>
                    </div>

                    {notificationMessage && (
                        <div className="message-box success" role="status">
                            {notificationMessage}
                        </div>
                    )}

                    {notificationError && (
                        <div className="message-box error" role="alert">
                            {notificationError}
                        </div>
                    )}

                    {notificationsLoading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading notifications...</p>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="empty-state">
                            <Bell size={45} />
                            <h3>No Notifications</h3>
                            <p>Student notifications will appear here.</p>
                        </div>
                    ) : filteredNotifications.length === 0 ? (
                        <div className="empty-state">
                            <Search size={40} />
                            <h3>No Matching Notifications</h3>
                            <p>Try another search or filter.</p>
                        </div>
                    ) : (
                        <div className="notifications-table-container">
                            <table className="notifications-table">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Notification</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredNotifications.map(notification => (
                                        <tr key={notification.notification_id}>
                                            <td>
                                                <div className="student-name">
                                                    <div className="student-avatar">
                                                        {notification.full_name
                                                            ? notification.full_name.charAt(0).toUpperCase()
                                                            : "S"}
                                                    </div>

                                                    <div>
                                                        <strong>{notification.full_name}</strong>
                                                        <small>{notification.email}</small>
                                                        <small>ID: #{notification.user_id}</small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="notification-message">
                                                    {notification.message}
                                                </div>
                                            </td>

                                            <td>
                                                {formatNotificationDate(notification.created_at)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`status-badge ${Number(notification.is_read) === 1
                                                        ? "approved"
                                                        : "pending"
                                                        }`}
                                                >
                                                    {Number(notification.is_read) === 1
                                                        ? "Read"
                                                        : "Unread"}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="delete-notification-btn"
                                                    disabled={
                                                        deletingNotification === notification.notification_id
                                                    }
                                                    onClick={() =>
                                                        handleDeleteNotification(
                                                            notification.notification_id
                                                        )
                                                    }
                                                >
                                                    <Trash2 size={16} />
                                                    {deletingNotification === notification.notification_id
                                                        ? "Deleting..."
                                                        : "Delete"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <p className="users-results-count">
                        Showing {filteredNotifications.length} of {notifications.length} notifications
                    </p>

                </section>

                {/* BORROWING REQUESTS */}
                <section className="requests-section" id="requests">

                    <div className="section-heading">
                        <div>
                            <h2>Borrowing Requests</h2>
                            <p>Review and manage student borrowing requests.</p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchRequests}
                            disabled={loading}
                        >
                            <RefreshCw
                                size={17}
                                className={loading ? "spin" : ""}
                            />
                            {loading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    {message && (
                        <div
                            className={`message-box ${messageType}`}
                            role="status"
                        >
                            {message}
                        </div>
                    )}

                    {loading ? (
                        <div className="loading-state">
                            <RefreshCw size={25} />
                            <p>Loading borrowing requests...</p>
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="empty-state">
                            <ClipboardList size={45} />
                            <h3>No Borrowing Requests</h3>
                            <p>Student borrowing requests will appear here.</p>
                        </div>
                    ) : (
                        <div className="requests-table-container">
                            <table className="requests-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Borrower</th>
                                        <th>Item Owner</th>
                                        <th>Resource</th>
                                        <th>Dates &amp; Days</th>
                                        <th>Total Rent</th>
                                        <th>Payment</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {requests.map(request => (
                                        <tr key={request.request_id}>
                                            <td>#{request.request_id}</td>

                                            <td>
                                                <strong>
                                                    {request.borrower_name || "Unknown Student"}
                                                </strong>
                                                <br />
                                                <small>
                                                    {request.borrower_email || "No email available"}
                                                </small>
                                            </td>

                                            <td>
                                                <strong>
                                                    {request.owner_name || "Unknown"}
                                                </strong>
                                                <br />
                                                <small>
                                                    {request.owner_email || ""}
                                                </small>
                                            </td>

                                            <td>
                                                {request.resource_name || "Unknown Resource"}
                                            </td>

                                            <td>
                                                {formatDate(request.start_date)} to {formatDate(request.end_date)}
                                                <br />
                                                <small>{request.rental_days || 1} day(s) × ₹{Number(request.daily_price || 0).toFixed(2)}/day</small>
                                            </td>

                                            <td>
                                                <strong>₹{Number(request.total_rental_amount || 0).toFixed(2)}</strong>
                                                <br />
                                                <small>{request.bill_number || `SS-BILL-${String(request.request_id).padStart(5, "0")}`}</small>
                                            </td>

                                            <td>
                                                <span
                                                    className={`status-badge ${request.payment_status === "Paid"
                                                        ? "approved"
                                                        : request.payment_status === "Pending"
                                                            ? "pending"
                                                            : "rejected"
                                                        }`}
                                                >
                                                    {request.payment_status || "Unpaid"}
                                                </span>
                                                {request.payment_method && (
                                                    <>
                                                        <br />
                                                        <small>{request.payment_method}</small>
                                                    </>
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`status-badge ${String(
                                                        request.request_status || ""
                                                    ).toLowerCase()}`}
                                                >
                                                    {request.request_status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="action-buttons">
                                                    {request.request_status === "Pending" && (
                                                        <>
                                                            <button
                                                                className="approve-btn"
                                                                disabled={processing !== null}
                                                                onClick={() =>
                                                                    handleRequest(
                                                                        request.request_id,
                                                                        "approve"
                                                                    )
                                                                }
                                                            >
                                                                {processing === request.request_id
                                                                    ? "Processing..."
                                                                    : (
                                                                        <>
                                                                            <CheckCircle size={16} />
                                                                            Approve
                                                                        </>
                                                                    )}
                                                            </button>

                                                            <button
                                                                className="reject-btn"
                                                                disabled={processing !== null}
                                                                onClick={() =>
                                                                    handleRequest(
                                                                        request.request_id,
                                                                        "reject"
                                                                    )
                                                                }
                                                            >
                                                                <XCircle size={16} />
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}

                                                    {Number(request.total_rental_amount || 0) > 0 &&
                                                        request.payment_status !== "Paid" &&
                                                        request.request_status !== "Rejected" &&
                                                        request.request_status !== "Cancelled" && (
                                                            <>
                                                                <button
                                                                    className="approve-btn"
                                                                    disabled={processing !== null}
                                                                    onClick={() => handleConfirmRentalPayment(request)}
                                                                >
                                                                    <CreditCard size={15} />
                                                                    Approve Payment
                                                                </button>

                                                                {request.payment_status === "Pending" && (
                                                                    <button
                                                                        className="reject-btn"
                                                                        disabled={processing !== null}
                                                                        onClick={() => handleRejectRentalPayment(request)}
                                                                    >
                                                                        <XCircle size={15} />
                                                                        Reject Payment
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}

                                                    {request.request_status !== "Pending" &&
                                                        (request.payment_status === "Paid" ||
                                                            Number(request.total_rental_amount || 0) === 0 ||
                                                            request.request_status === "Rejected" ||
                                                            request.request_status === "Cancelled") && (
                                                            <span className="completed-label">
                                                                Completed
                                                            </span>
                                                        )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                {/* REQUEST SUMMARY */}
                <section className="request-summary">
                    <div>
                        <Clock size={22} />
                        <span>Pending: {pendingRequests.length}</span>
                    </div>

                    <div>
                        <CheckCircle size={22} />
                        <span>Approved: {approvedRequests.length}</span>
                    </div>

                    <div>
                        <XCircle size={22} />
                        <span>Rejected: {rejectedRequests.length}</span>
                    </div>
                </section>

            </main>
        </div>
    );
}

export default AdminDashboard;
