"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type Props = {
  disabled: boolean;
  onSubmit: (text: string) => void;
};

export function TextInput({ disabled, onSubmit }: Props) {
  const [text, setText] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean || disabled) return;
    onSubmit(clean);
    setText("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <div className="flex-1">
        <Input
          label="Type a message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          autoComplete="off"
          placeholder="For example: What are your opening hours?"
          disabled={disabled}
        />
      </div>
      <Button type="submit" disabled={disabled || !text.trim()} aria-label="Send message">
        <Send className="size-4" strokeWidth={1.75} aria-hidden="true" />
        Send
      </Button>
    </form>
  );
}
