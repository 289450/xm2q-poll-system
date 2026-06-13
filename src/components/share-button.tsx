"use client";

import { useState } from "react";

interface ShareButtonProps {
  pollId: number;
  pollTitle: string;
  className?: string;
  size?: "sm" | "md";
}

export default function ShareButton({ pollId, pollTitle, className = "", size = "md" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const shareUrl = `${window.location.origin}/poll/${pollId}`;

    try {
      // Try native share API first (mobile)
      if (navigator.share) {
        await navigator.share({
          title: pollTitle,
          text: `来参与投票：${pollTitle}`,
          url: shareUrl,
        });
        return;
      }

      // Fallback to clipboard
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // User cancelled share or error
      console.error("Share failed:", err);
    }
  };

  const sizeClasses = size === "sm" ? "p-1.5" : "p-2";
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <button
      onClick={handleShare}
      className={`rounded-lg border hover:bg-muted transition-colors ${sizeClasses} ${className}`}
      title="分享投票"
    >
      {copied ? (
        <svg className={`${iconSize} text-green-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ) : (
        <svg className={iconSize} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
        </svg>
      )}
    </button>
  );
}
