// hooks/useSocket.ts
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseSocketOptions {
  userId?: string;
  userRole?: string;
}

export function useSocket(options?: UseSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const userIdRef = useRef<string | undefined>(options?.userId);
  const userRoleRef = useRef<string | undefined>(options?.userRole);

  useEffect(() => {
    const socket = io({
      path: '/api/socket',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('✅ Socket.IO connecté');
      setIsConnected(true);
      
      // Rejoindre les rooms automatiquement à la connexion
      if (userIdRef.current) {
        socket.emit('join-user-room', userIdRef.current);
        console.log(`📡 Rejoint room utilisateur: ${userIdRef.current}`);
      }
      
      if (userRoleRef.current) {
        socket.emit('join-role-room', userRoleRef.current);
        console.log(`📡 Rejoint room rôle: ${userRoleRef.current}`);
      }
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket.IO déconnecté');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, []);

  // Mettre à jour les références quand les props changent
  useEffect(() => {
    userIdRef.current = options?.userId;
    userRoleRef.current = options?.userRole;
    
    if (socketRef.current && isConnected) {
      if (options?.userId) {
        socketRef.current.emit('join-user-room', options.userId);
      }
      if (options?.userRole) {
        socketRef.current.emit('join-role-room', options.userRole);
      }
    }
  }, [options?.userId, options?.userRole, isConnected]);

  const emit = useCallback((event: string, data?: any) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit(event, data);
    }
  }, [isConnected]);

  const on = useCallback((event: string, callback: (...args: any[]) => void) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback);
    }
  }, []);

  const off = useCallback((event: string, callback?: (...args: any[]) => void) => {
    if (socketRef.current) {
      socketRef.current.off(event, callback);
    }
  }, []);

  const joinRoom = useCallback((room: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('join-room', room);
      console.log(`📡 Joint room: ${room}`);
    }
  }, [isConnected]);

  const leaveRoom = useCallback((room: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('leave-room', room);
      console.log(`📡 Quitté room: ${room}`);
    }
  }, [isConnected]);

  return { 
    socket: socketRef.current, 
    isConnected, 
    emit, 
    on, 
    off, 
    joinRoom,
    leaveRoom 
  };
}