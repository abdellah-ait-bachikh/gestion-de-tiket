// app/api/socket/route.ts
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  // Vérifier si l'instance io existe déjà (créée par server.ts)
  const io = (global as any).io;

  if (!io) {
    console.log("⚠️ Socket.IO non initialisé par server.ts");
    return new Response(
      "Socket.IO server not initialized. Please start with node server.ts",
      { status: 500 },
    );
  }

  console.log("✅ Socket.IO instance exists, ready to accept connections");

  return new Response("Socket.IO server running", { status: 200 });
}

// Fonctions utilitaires
export const emitToUser = (userId: string, event: string, data: any) => {
  const io = (global as any).io;
  if (io) {
    io.to(`user-${userId}`).emit(event, data);
    console.log(`📤 Émis à user-${userId}: ${event}`);
  }
};

export const emitToRole = (role: string, event: string, data: any) => {
  const io = (global as any).io;
  if (io) {
    io.to(`role-${role}`).emit(event, data);
    console.log(`📤 Émis à role-${role}: ${event}`);
  }
};

export const emitToRoom = (room: string, event: string, data: any) => {
  const io = (global as any).io;
  if (io) {
    io.to(room).emit(event, data);
    console.log(`📤 Émis à room ${room}: ${event}`);
  }
};

export const emitToAll = (event: string, data: any) => {
  const io = (global as any).io;
  if (io) {
    io.emit(event, data);
    console.log(`📤 Émis à tous: ${event}`);
  }
};

export const getIO = () => (global as any).io;
