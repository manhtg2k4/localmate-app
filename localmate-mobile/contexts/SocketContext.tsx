import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import { BASE_URL } from '../constants/api';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  joinBookingRoom: (bookingId: string) => void;
  leaveBookingRoom: (bookingId: string) => void;
  sendMessage: (bookingId: string, data: any) => void;
  sendTyping: (bookingId: string, isTyping: boolean) => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, logout } = useAuth();
  const userId = user?._id;
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  // Connect when a user signs in (the provider mounts before login, so a one-time connect at start-up never
  // had a token) and disconnect on sign-out.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const connect = async () => {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token || cancelled) return;

      const s = io(BASE_URL.replace('/api/v1', ''), {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000
      });
      socketRef.current = s;
      s.on('connect', () => setIsConnected(true));
      s.on('disconnect', () => setIsConnected(false));
      // The admin blocked this account: leave the app right away.
      s.on('account:blocked', () => { void logoutRef.current(); });
      s.on('connect_error', (err) => {
        console.error('Socket error:', err.message);
      });
      setSocket(s);
    };

    connect();
    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [userId]);

  const joinBookingRoom = (bookingId: string) => {
    socketRef.current?.emit('join:booking', bookingId);
  };

  const leaveBookingRoom = (bookingId: string) => {
    socketRef.current?.emit('leave:booking', bookingId);
  };

  const sendMessage = (bookingId: string, data: any) => {
    socketRef.current?.emit('message:send', { bookingId, ...data });
  };

  const sendTyping = (bookingId: string, isTyping: boolean) => {
    socketRef.current?.emit(isTyping ? 'typing:start' : 'typing:stop', { bookingId });
  };

  return (
    <SocketContext.Provider value={{
      socket,
      isConnected,
      joinBookingRoom,
      leaveBookingRoom,
      sendMessage,
      sendTyping
    }}>
      {children}
    </SocketContext.Provider>
  );
};

/** Re-run `onUpdate` (e.g. reload the booking list) when the other party changes a booking, or a new one arrives. */
export const useBookingUpdates = (onUpdate: () => void) => {
  const { socket } = useSocket();
  const callback = useRef(onUpdate);
  callback.current = onUpdate;

  useEffect(() => {
    if (!socket) return;
    const handler = () => callback.current();
    socket.on('booking:updated', handler);
    socket.on('booking:new', handler);
    return () => {
      socket.off('booking:updated', handler);
      socket.off('booking:new', handler);
    };
  }, [socket]);
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be inside SocketProvider');
  return ctx;
};
