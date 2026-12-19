import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();

  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const userId = user?.id || user?._id;

    if (!userId) {
      setSocket(null);
      setConnected(false);
      return;
    }

    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      new URL(import.meta.env.VITE_API_URL).origin;

    console.log(
      "Connecting to LegalEase Socket.IO:",
      socketUrl
    );

    const client = io(socketUrl, {
      transports: ["polling", "websocket"],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    function handleConnect() {
      console.log(
        "LegalEase Socket.IO connected:",
        client.id
      );

      setConnected(true);

      client.emit("join:user", userId);
    }

    function handleDisconnect(reason) {
      console.log(
        "LegalEase Socket.IO disconnected:",
        reason
      );

      setConnected(false);
    }

    function handleError(error) {
      console.error(
        "LegalEase Socket.IO error:",
        error.message
      );

      setConnected(false);
    }

    client.on("connect", handleConnect);
    client.on("disconnect", handleDisconnect);
    client.on("connect_error", handleError);

    setSocket(client);

    return () => {
      client.off("connect", handleConnect);
      client.off("disconnect", handleDisconnect);
      client.off("connect_error", handleError);

      client.disconnect();
    };
  }, [user?.id, user?._id]);

  const value = useMemo(
    () => ({
      socket,
      connected,
    }),
    [socket, connected]
  );

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}