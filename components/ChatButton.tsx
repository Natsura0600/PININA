"use client";

export default function ChatButton({ className = "" }: { className?: string }) {
  return (
    <button onClick={() => dispatchEvent(new Event("pinina:chat"))} className={className}>
      💬 <span>Pedir por chat</span>
    </button>
  );
}
