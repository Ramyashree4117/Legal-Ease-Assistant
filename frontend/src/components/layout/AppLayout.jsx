import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { SocketProvider, useSocket } from "../../context/SocketContext";
import Toast from "../common/Toast";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

function Shell() {
  const { lastNotification } = useSocket();
  const { user } = useAuth();
  const [closed, setClosed] = useState(null);
  return <div className={user?.role === "ADMIN" ? "app-shell admin-shell" : "app-shell"}><Sidebar/><main className="main"><Topbar/><div className="page"><Outlet/></div></main><Toast message={lastNotification && lastNotification._id !== closed ? lastNotification.message : null} onClose={()=>setClosed(lastNotification?._id)}/></div>
}
export default function AppLayout() { return <SocketProvider><Shell/></SocketProvider> }
