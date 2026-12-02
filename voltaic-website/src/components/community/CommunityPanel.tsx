"use client";

import { useState } from "react";
import { type Post, type PostSection, SECTIONS, SEED_POSTS, encodeCircuit } from "@/lib/community";
import { type LevelId, levelSpec } from "@/lib/levels";
import { useCommunity } from "@/store/community";
import { useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { useSession } from "@/store/session";
import { simulate } from "@/lib/circuit/simulate";
import { fmtI, fmtV } from "@/lib/format";
import { DrawingSheet, useDrawingViewer } from "../levels/DrawingSheet";
import { CircuitThumb } from "./CircuitThumb";

/** 두 칸으로 묶어 보여준다. 내가 올린 회로는 프로필에서 따로 본다 */
type Group = "follow" | "reference";
const GROUPS: { id: Group; label: string; sections: PostSection[]; hint: string }[] = [
  { id: "follow", label: "따라 만들기", sections: ["tutorial", "lab"], hint: "전문가가 가르치려고 그린 도면과 중급자의 실험 회로예요" },
  { id: "reference", label: "실무 레퍼런스", sections: ["reference"], hint: "보호 회로·정격까지 챙긴 실제 제작용 회로예요" },
];

const DEFAULT_GROUP: Record<LevelId, Group> = {
  sprout: "follow",
  kid: "follow",
  apprentice: "follow",
  maker: "follow",
  engineer: "reference",
  pro: "reference",
};

/** 회로 광장: 남이 만든 회로를 보고, 열고, 따라 만들고, 내 회로를 올린다 */
export function CommunityPanel() {
  const level = useProfile((s) => s.level)!;
  const [group, setGroup] = useState<Group>(DEFAULT_GROUP[level]);
  const [writing, setWriting] = useState(false);
  const mine = useCommunity((s) => s.mine);
  const pro = level === "pro";
  const practical = level === "pro" || level === "engineer";

  const current = GROUPS.find((g) => g.id === group)!;
  const posts = [...mine, ...SEED_POSTS].filter((p) => current.sections.includes(p.section));
  const hint = current.hint;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            onClick={() => setGroup(g.id)}
            className={`rounded-lg py-1.5 text-[11px] font-bold transition ${group === g.id ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">{hint}</p>

      {writing ? (
        <PublishForm onDone={() => setWriting(false)} />
      ) : (
        <button
          onClick={() => setWriting(true)}
          className="rounded-xl bg-[#1E3A8A] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0F172A]"
        >
          + 지금 회로 올리기
        </button>
      )}

      {posts.map((p) => (
        <PostCard key={p.id} post={p} pro={pro} practical={practical && p.section === "reference"} />
      ))}

      <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
        지금은 올린 회로와 좋아요가 이 기기에만 저장돼요. 다른 사람에게 보여주려면 ‘링크 복사’로 보내 주세요. 내가 올린 회로는 오른쪽 위
        프로필에서 모아 볼 수 있어요.
      </p>
    </div>
  );
}

function PostCard({ post: p, pro, practical }: { post: Post; pro: boolean; practical: boolean }) {
  const liked = useCommunity((s) => !!s.liked[p.id]);
  const remixed = useCommunity((s) => s.remixed[p.id] ?? 0);
  const { toggleLike, countRemix, remove } = useCommunity.getState();
  const { loadDoc, toast } = useEditor.getState();
  const author = levelSpec(p.authorLevel);

  const open = () => {
    loadDoc(p.doc);
    countRemix(p.id);
    toast(`‘${p.title}’을(를) 열었어요. 마음껏 고쳐 보세요`);
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#c=${encodeCircuit(p.doc)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("공유 링크를 복사했어요");
    } catch {
      toast("링크를 복사하지 못했어요");
    }
  };

  // 엔지니어·프로: 교육용 그림 대신 도면 양식, 좋아요·따라 만들기 없이 실무 정보만
  if (practical) {
    const r = simulate(p.doc);
    const no = `REF-${p.id
      .replace(/^seed-|^mine-/, "")
      .slice(0, 8)
      .toUpperCase()}`;
    return (
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button
          onClick={() => useDrawingViewer.getState().show({ doc: p.doc, no, title: p.title, notes: [p.description] })}
          className="block w-full"
        >
          <DrawingSheet doc={p.doc} no={no} title={p.title} className="h-32 w-full border-b border-slate-100" />
        </button>
        <div className="p-3">
          <h4 className="text-xs font-extrabold leading-snug text-[#0F172A]">{p.title}</h4>
          <dl className="mt-1.5 grid grid-cols-3 gap-1 font-mono text-[10px] text-slate-600">
            <div>
              <dt className="font-sans text-slate-400">전원</dt>
              <dd>{fmtV(r.summary.voltage)}</dd>
            </div>
            <div>
              <dt className="font-sans text-slate-400">총 전류</dt>
              <dd>{fmtI(r.summary.current)}</dd>
            </div>
            <div>
              <dt className="font-sans text-slate-400">부품</dt>
              <dd>{p.doc.components.length}점</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">{p.description}</p>
          <div className="mt-2 flex items-center gap-1.5">
            <button onClick={open} className={chip}>
              회로판에서 열기
            </button>
            <button onClick={share} className={chip}>
              링크 복사
            </button>
            <span className="ml-auto text-[10px] text-slate-400">
              {p.author || "익명"} · {p.createdAt}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <CircuitThumb doc={p.doc} className="h-28 w-full bg-slate-50" />
      <div className="p-3">
        <h4 className="text-sm font-extrabold leading-snug text-[#0F172A]">{p.title}</h4>
        <p className="mt-0.5 text-[11px] text-slate-400">
          {p.author || "익명"} · {author.name} · {p.createdAt}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">{p.description}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <button onClick={open} className={chip}>
            열기
          </button>
          {!pro && (
            <button onClick={() => useSession.getState().startFollow(p.title, p.doc)} className={chip}>
              👣 따라 만들기
            </button>
          )}
          <button onClick={share} className={chip}>
            링크 복사
          </button>
          {p.mine && (
            <button onClick={() => remove(p.id)} className="text-[11px] font-bold text-red-500">
              삭제
            </button>
          )}
          <span className="ml-auto flex items-center gap-2 text-[11px] font-bold text-slate-400">
            <button onClick={() => toggleLike(p.id)} className={liked ? "text-red-500" : "hover:text-red-400"} aria-pressed={liked}>
              {liked ? "♥" : "♡"} {p.likes + (liked ? 1 : 0)}
            </button>
            <span title="열어 본 수">↗ {p.remixes + remixed}</span>
          </span>
        </div>
      </div>
    </article>
  );
}

function PublishForm({ onDone }: { onDone(): void }) {
  const doc = useEditor((s) => s.doc);
  const { level, nickname } = useProfile();
  const publish = useCommunity((s) => s.publish);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [section, setSection] = useState<PostSection>(level === "pro" || level === "engineer" ? "reference" : "lab");
  const empty = doc.components.length === 0;

  return (
    <form
      className="flex flex-col gap-2 rounded-2xl border border-[#1E3A8A]/30 bg-white p-3 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        publish({ title: title.trim(), description: description.trim(), section, author: nickname.trim(), authorLevel: level!, doc });
        onDone();
      }}
    >
      {empty ? (
        <p className="text-xs text-slate-500">회로판이 비어 있어요. 회로를 만든 뒤 올려 주세요.</p>
      ) : (
        <CircuitThumb doc={doc} className="h-24 w-full rounded-xl bg-slate-50" />
      )}
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목" maxLength={40} required className={field} />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="어떤 회로인지, 무엇을 바꿔 보면 좋은지"
        maxLength={200}
        rows={3}
        className={`${field} resize-none`}
      />
      <select value={section} onChange={(e) => setSection(e.target.value as PostSection)} className={field}>
        {SECTIONS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      {!nickname && <p className="text-[11px] text-slate-400">닉네임은 오른쪽 위 프로필에서 정할 수 있어요 (없으면 ‘익명’).</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onDone} className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600">
          취소
        </button>
        <button
          type="submit"
          disabled={empty}
          className="flex-1 rounded-xl bg-[#1E3A8A] py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          올리기
        </button>
      </div>
    </form>
  );
}

const chip =
  "rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-[#1E3A8A] hover:text-[#1E3A8A]";
const field =
  "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A] focus:bg-white";
