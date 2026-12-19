import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import AppRoutes from "./routes/AppRoutes";

function Protected(){const {user,loading}=useAuth();if(loading)return <div className="loading-screen">Loading LegalEase…</div>;return user?<AppRoutes/>:<Navigate to="/login" replace/>}
export default function App(){return <Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/*" element={<Protected/>}/></Routes>}
