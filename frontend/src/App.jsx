import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  Link,
} from "react-router-dom";
import {
  BookOpen,
  Laptop,
  Calculator,
  ArrowRight,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";

import API from "./services/api";
import StudentDashboard from "./pages/StudentDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import "./App.css";

function AuthBrandPanel({ admin = false }) {
  return (
    <div className="auth-left">
      <div className="brand">
        <div className="brand-icon">
          {admin ? <ShieldCheck size={25} /> : <BookOpen size={25} />}
        </div>
        <span>ShareSpace</span>
      </div>

      <div className="hero-content">
        <div className="hero-badge">
          {admin ? <ShieldCheck size={17} /> : <GraduationCap size={17} />}
          <span>{admin ? "Secure Administrator Portal" : "Built for Campus Communities"}</span>
        </div>
        <h1>
          {admin ? <>Manage Better.<br /><span>Share Smarter.</span><br />Grow Together.</> : <>Share More.<br /><span>Waste Less.</span><br />Grow Together.</>}
        </h1>
        <p>
          {admin
            ? "Manage students, shared resources and borrowing requests from one secure administration workspace."
            : "A smarter way for students to share books, electronics, calculators and academic resources. Connect, borrow and contribute to your campus community."}
        </p>
        {!admin && (
          <div className="resource-cards">
            <div className="resource-card"><BookOpen size={25} /><span>Books</span></div>
            <div className="resource-card"><Laptop size={25} /><span>Electronics</span></div>
            <div className="resource-card"><Calculator size={25} /><span>Calculators</span></div>
          </div>
        )}
      </div>

      <div className="hero-footer">© 2026 ShareSpace. Made for students.</div>
    </div>
  );
}

function PasswordField({ value, onChange, showPassword, setShowPassword, name = "password" }) {
  return (
    <div className="input-group">
      <Lock size={19} />
      <input
        type={showPassword ? "text" : "password"}
        name={name}
        placeholder="Enter your password"
        value={value}
        onChange={onChange}
        autoComplete="current-password"
        required
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={showPassword ? "Hide password" : "Show password"}
        onClick={() => setShowPassword(!showPassword)}
      >
        {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "", email: "", password: "", department: "", phone: "",
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      if (isLogin) {
        const response = await API.post("/auth/login", {
          email: formData.email,
          password: formData.password,
        });
        const { token, user } = response.data;
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        navigate("/student");
      } else {
        const response = await API.post("/auth/register", {
          full_name: formData.full_name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          department: formData.department,
        });
        setMessage(response.data.message || "Registration successful. Please sign in.");
        setMessageType("success");
        setIsLogin(true);
        setFormData({ full_name: "", email: formData.email, password: "", department: "", phone: "" });
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to connect to server.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <AuthBrandPanel />
      <div className="auth-right">
        <div className="auth-box">
          <div className="mobile-brand"><BookOpen size={27} /> ShareSpace</div>
          <div className="welcome-text">
            <span className="welcome-label">{isLogin ? "STUDENT PORTAL" : "JOIN OUR COMMUNITY"}</span>
            <h2>{isLogin ? "Sign in to ShareSpace" : "Create your account"}</h2>
            <p>{isLogin ? "Enter your student credentials to continue." : "Start sharing resources with your campus community."}</p>
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && <>
              <label>Full Name</label>
              <div className="input-group"><User size={19} /><input name="full_name" placeholder="Enter your full name" value={formData.full_name} onChange={handleChange} autoComplete="name" required /></div>
              <label>Phone Number</label>
              <div className="input-group"><input name="phone" type="tel" placeholder="Enter phone number" value={formData.phone} onChange={handleChange} required /></div>
              <label>Department</label>
              <div className="input-group"><GraduationCap size={19} /><select name="department" value={formData.department} onChange={handleChange} required>
                <option value="">Select department</option><option value="AI&DS">AI &amp; DS</option><option value="CSE">Computer Science</option><option value="ISE">Information Science</option><option value="ECE">Electronics</option><option value="EEE">Electrical</option><option value="ME">Mechanical</option><option value="CIVIL">Civil</option>
              </select></div>
            </>}

            <label>Email Address</label>
            <div className="input-group"><Mail size={19} /><input type="email" name="email" placeholder="student@example.com" value={formData.email} onChange={handleChange} autoComplete="email" required /></div>
            <label>Password</label>
            <PasswordField value={formData.password} onChange={handleChange} showPassword={showPassword} setShowPassword={setShowPassword} />

            {message && <div className={`message-box ${messageType}`} role="alert">{message}</div>}
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Please wait..." : isLogin ? "Student Sign In" : "Create Account"}
              {!loading && <ArrowRight size={19} />}
            </button>
          </form>

          <div className="switch-auth">
            {isLogin ? "New to ShareSpace?" : "Already have an account?"}
            <button type="button" onClick={() => { setIsLogin(!isLogin); setMessage(""); }}>
              {isLogin ? "Create Account" : "Sign In"}
            </button>
          </div>
          <div className="portal-switch">
            <ShieldCheck size={17} />
            <span>Are you an administrator?</span>
            <Link to="/admin-login">Admin Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const response = await API.post("/auth/admin/login", { email, password });
      const { token, user } = response.data;
      if (user?.role !== "admin") {
        throw new Error("Administrator access could not be verified.");
      }
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/admin");
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container admin-auth-container">
      <AuthBrandPanel admin />
      <div className="auth-right">
        <div className="auth-box">
          <div className="mobile-brand"><ShieldCheck size={27} /> ShareSpace Admin</div>
          <div className="welcome-text">
            <span className="welcome-label">ADMINISTRATOR PORTAL</span>
            <h2>Administrator Sign In</h2>
            <p>Sign in using your authorized administrator account.</p>
          </div>
          <form onSubmit={handleSubmit}>
            <label>Administrator Email</label>
            <div className="input-group"><Mail size={19} /><input type="email" name="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></div>
            <label>Password</label>
            <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} showPassword={showPassword} setShowPassword={setShowPassword} />
            {message && <div className="message-box error" role="alert">{message}</div>}
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Verifying..." : "Admin Sign In"}
              {!loading && <ShieldCheck size={19} />}
            </button>
          </form>
          <div className="portal-switch">
            <GraduationCap size={17} />
            <span>Looking for student access?</span>
            <Link to="/">Student Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("token");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!token || !user) {
    return <Navigate to={role === "admin" ? "/admin-login" : "/"} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/student"} replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/admin-login" element={<AdminLoginPage />} />
        <Route path="/student" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
