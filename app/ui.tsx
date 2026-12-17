import * as Dialog from "@radix-ui/react-dialog";
import * as Select from "@radix-ui/react-select";
import * as Switch from "@radix-ui/react-switch";
import {
  ChevronDown,
  Check,
  X,
  Ellipsis,
  Heart,
  Send,
  Bookmark,
  MessageCircle,
  ThumbsUp,
  Repeat2,
  Globe2,
  ChartNoAxesColumn,
  BadgeCheck,
  type LucideIcon,
} from "lucide-react";
import { type Campaign, type Platform, splitThread } from "@/lib/model";
import type { ReactNode } from "react";
export type Translate = (ro: string, en: string) => string;
export function Modal({
  title,
  children,
  close,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  drawer?: boolean;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          className={drawer ? "drawer" : "modal"}
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="tool" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Tool({
  icon: Icon,
  label,
  click,
  active = false,
  disabled = false,
}: {
  icon: LucideIcon;
  label: string;
  click: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      className={"tool " + (active ? "active" : "")}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={click}
    >
      <Icon fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <Switch.Root
      className="switch"
      checked={value}
      onCheckedChange={onChange}
      aria-label={label}
    >
      <Switch.Thumb />
    </Switch.Root>
  );
}
export function Choice<T extends string>({
  label,
  icon: Icon,
  choices,
  value,
  change,
  names,
}: {
  label: string;
  icon: LucideIcon;
  choices: readonly T[];
  value: T;
  change: (v: T) => void;
  names?: Partial<Record<T, string>>;
}) {
  return (
    <div className="field min-w-0">
      <span>{label}</span>
      <Select.Root value={value} onValueChange={(v) => change(v as T)}>
        <Select.Trigger className="choice" aria-label={label}>
          <Icon />
          <Select.Value />
          <Select.Icon asChild>
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className="options" position="popper" sideOffset={6}>
            <Select.Viewport>
              {choices.map((v) => (
                <Select.Item key={v} value={v}>
                  <Select.ItemText>{names?.[v] ?? v}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
export const labels = {
  facebook: "Facebook",
  tiktok: "TikTok",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
};
export function Social({ p }: { p: Platform }) {
  if (p === "facebook")
    return (
      <svg className="logo fb" viewBox="0 0 24 24">
        <path
          fill="white"
          d="M14 24V14h3l.6-4H14V8q0-2 2-2h2V2h-3q-5 0-5 5v3H7v4h3v10Z"
        />
      </svg>
    );
  if (p === "tiktok")
    return (
      <svg className="logo tik" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13 2h4a5 5 0 0 0 5 5v4a9 9 0 0 1-5-1.6v6.2A7 7 0 1 1 10 9v4a3 3 0 1 0 3 3Z" />
      </svg>
    );
  return p === "instagram" ? (
    <span className="ig logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.25">
        <rect x="3" y="3" width="18" height="18" rx="5.6" />
        <circle cx="12" cy="12" r="4.25" />
        <circle cx="17.5" cy="6.8" r="1.25" fill="white" stroke="none" />
      </svg>
    </span>
  ) : p === "linkedin" ? (
    <svg className="li logo" viewBox="0 0 24 24" fill="white">
      <circle cx="5.6" cy="5.6" r="2.1" />
      <path d="M4 9h3.4v11H4zm6 0h3v1.5c2-3 7-2.4 7 2.8V20h-3.4v-6c0-3-3.2-3-3.2 0v6H10Z" />
    </svg>
  ) : (
    <svg className="logo" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.8 2H22l-7.5 8.6L23.3 22h-6.9l-5.5-7.2L4.6 22H1.4l8-9.2L1 2h7.1l5 6.6zm-1.1 18h1.9L7 3.9H5z" />
    </svg>
  );
}
function Caption({ content }: { content: string }) {
  return (
    <>
      {content.split(/(#[\p{L}\p{N}_]+)/gu).map((s, i) =>
        i % 2 ? (
          <span className="hashtag" key={i}>
            {s}
          </span>
        ) : (
          s
        ),
      )}
    </>
  );
}
export function Post({ c, p, t }: { c: Campaign; p: Platform; t: Translate }) {
  const sola = c.name === "Sola";
  const handle = sola
    ? "drinksola"
    : c.name === "Nexus Social AI"
      ? "nexus_social_ai"
      : c.name.toLowerCase().replace(/[^\p{L}\d_.]/gu, "") || "nexus";
  const avatar = (
    <span className={"avatar " + (sola ? "sola" : "")}>
      {sola ? (
        "Sola"
      ) : c.name === "Nexus Social AI" ? (
        <img src="/mark.svg" alt="" />
      ) : (
        c.name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
  const pic = c.photo && (
    <img
      className="post-img"
      alt={t("Imaginea campaniei", "Campaign image")}
      src={c.photo}
    />
  );
  const more = <Ellipsis className="ml-auto" />;
  const body = c.posts[p] || "";
  return (
    <article className={"post " + p} key={p}>
      {p === "instagram" ? (
        <>
          <div className="author">
            <div className="ring-ig">{avatar}</div>
            <b>{handle}</b>
            {sola && <BadgeCheck className="verified" />}
            {more}
          </div>
          {pic}
          <div className="post-base">
            {pic && (
              <div className="reaction">
                <Heart />
                <MessageCircle />
                <Send />
                <Bookmark className="ml-auto" />
              </div>
            )}
            <div className="caption">
              <b>{handle}</b> <Caption content={body} />
            </div>
            {!pic && (
              <div className="reaction mt-3">
                <Heart />
                <MessageCircle />
                <Send />
                <Bookmark className="ml-auto" />
              </div>
            )}
          </div>
        </>
      ) : p === "tiktok" ? (
        <div className="vertical">
          {pic}
          <div>
            <b>@{handle}</b>
            <div className="caption">
              <Caption content={body} />
            </div>
          </div>
          <aside>
            <Heart />
            <MessageCircle />
            <Bookmark />
            <Send />
          </aside>
        </div>
      ) : p === "linkedin" || p === "facebook" ? (
        <>
          <div className="author">
            {avatar}
            <div>
              <b>{c.name}</b>
              <small className="flex items-center gap-1">
                {t("Acum", "Now")} · <Globe2 size={12} />
              </small>
            </div>
            {more}
          </div>
          <div className="caption px-4 pb-3">
            <Caption content={body} />
          </div>
          {pic}
          <div className="reaction px-4 py-3 justify-around">
            <ThumbsUp />
            <MessageCircle />
            {p === "linkedin" && <Repeat2 />}
            <Send />
          </div>
        </>
      ) : (
        splitThread(body).map((s, i) => (
          <div className="tweet" key={i}>
            {avatar}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <b className="truncate">{c.name}</b>
                <small className="truncate">@{handle}</small>
                {more}
              </div>
              <div className="caption my-2">
                <Caption content={s} />
              </div>
              {!i && pic}
              <div className="reaction mt-3 justify-between">
                <MessageCircle />
                <Repeat2 />
                <Heart />
                <ChartNoAxesColumn />
                <Bookmark />
              </div>
            </div>
          </div>
        ))
      )}
    </article>
  );
}
