import { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import type { CommunityMember } from "../domain/types";
import { community } from "../data/mock";
import { BackLink, Icon, PageTitle } from "./components";
import { useI18n } from "./I18n";
import { useFormState } from "./useFormState";
import { transitionView } from "./viewTransition";

type Props = {
  members: CommunityMember[];
  section: string;
  registered: boolean;
  create: (name: string, note: string) => string | null;
  update: (id: string, name: string, note: string) => boolean;
  archive: (id: string, archived: boolean) => boolean;
};

function CommunityCode({ member }: { member: CommunityMember }) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const link = `#/invitation/${encodeURIComponent(member.invitationId)}`;
  useEffect(() => {
    let active = true;
    setCode("");
    setError(false);
    QRCode.toDataURL(`${location.origin}${location.pathname}${link}`, {
      width: 768,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((value) => {
        if (active) setCode(value);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [link]);
  return (
    <section className="communityCode">
      <h2>{t("邀请二维码")}</h2>
      <p className="communityRecipient">{member.name}</p>
      {code ? (
        <Image
          unoptimized
          src={code}
          width={240}
          height={240}
          alt={t("社区邀请二维码")}
        />
      ) : (
        <p role="status">
          {t(error ? "二维码生成失败，请刷新重试。" : "正在生成二维码…")}
        </p>
      )}
      <div className="communityActions">
        {code && (
          <a
            className="primary"
            download="Senior-Gigs-community-invite.png"
            href={code}
          >
            {t("保存二维码")}
          </a>
        )}
        <a className="secondary" href={link}>
          {t("预览邀请")}
        </a>
      </div>
    </section>
  );
}

function MemberEditor({
  member,
  update,
  archive,
  close,
}: {
  member: CommunityMember;
  update: Props["update"];
  archive: Props["archive"];
  close: () => void;
}) {
  const { t } = useI18n();
  const draft = useFormState({ name: member.name, note: member.note });
  const { name, note } = draft.value;
  const setName = (name: string) => draft.update((old) => ({ ...old, name }));
  const setNote = (note: string) => draft.update((old) => ({ ...old, note }));
  const [saved, setSaved] = useState(false);
  return (
    <section className="panel communityEditor">
      <button type="button" className="textLink" onClick={close}>
        ← {t("返回用户名单")}
      </button>
      <h2>{t("用户资料")}</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const success = update(member.id, name, note);
          setSaved(success);
        }}
      >
        <label>
          {t("用户称呼")}
          <input
            required
            maxLength={24}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
          />
        </label>
        <label>
          {t("备注（选填）")}
          <textarea
            aria-label={t("备注（选填）")}
            maxLength={200}
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setSaved(false);
            }}
          />
        </label>
        <button className="primary" type="submit">
          {t("保存修改")}
        </button>
        {saved && <p role="status">{t("已保存")}</p>}
      </form>
      {!member.archived && !member.registeredAt && (
        <CommunityCode member={member} />
      )}
      <div className="communityArchive">
        <p className="hint">
          {t(
            member.archived
              ? "恢复后，尚未登记的邀请可继续使用。"
              : "归档会停用尚未登记的邀请，记录可随时恢复。",
          )}
        </p>
        <button
          className="secondary"
          type="button"
          onClick={() => {
            if (archive(member.id, !member.archived)) close();
          }}
        >
          {t(member.archived ? "恢复用户" : "归档用户")}
        </button>
      </div>
    </section>
  );
}

export function Community({
  members,
  section,
  registered,
  create,
  update,
  archive,
}: Props) {
  const { t, language } = useI18n();
  const manage = section === "members";
  const draft = useFormState({ name: "", note: "" });
  const { name, note } = draft.value;
  const setName = (name: string) => draft.update((old) => ({ ...old, name }));
  const setNote = (note: string) => draft.update((old) => ({ ...old, note }));
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("active");
  const created = members.find((m) => m.id === createdId);
  const selected = members.find((m) => m.id === selectedId);
  const visible = members.filter(
    (m) =>
      (filter === "archived"
        ? m.archived
        : !m.archived &&
          (filter === "active" ||
            (filter === "joined" ? !!m.registeredAt : !m.registeredAt))) &&
      `${m.name} ${m.note}`
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
  );
  const status = (m: CommunityMember) =>
    m.archived ? "已归档" : m.registeredAt ? "已登记" : "待登记";
  const date = (value: string) =>
    new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", {
      month: "short",
      day: "numeric",
      timeZone: "Asia/Shanghai",
    }).format(new Date(value));
  return (
    <div className="narrow communityPage">
      <BackLink href={registered ? "#/jobs" : "#/"}>{t("返回找工作")}</BackLink>
      <PageTitle title={t("社区中心")} />
      <div className="communityIdentity">
        <span>
          <Icon name="community" size={30} />
        </span>
        <strong>{t(community.name)}</strong>
      </div>
      <nav className="communityTabs" aria-label={t("社区功能")}>
        <a href="#/community" aria-current={!manage ? "page" : undefined}>
          <Icon name="person" />
          {t("邀请用户")}
        </a>
        <a
          href="#/community/members"
          aria-current={manage ? "page" : undefined}
        >
          <Icon name="applications" />
          {t("用户管理")}
        </a>
      </nav>
      {!manage ? (
        <>
          {created ? (
            <>
              <CommunityCode member={created} />
              <div className="communityActions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    transitionView(() => setCreatedId(null), "step");
                    draft.discard();
                  }}
                >
                  {t("再邀请一位")}
                </button>
                <a className="textLink" href="#/community/members">
                  {t("查看用户名单")} →
                </a>
              </div>
            </>
          ) : (
            <section className="panel communityInvite">
              <h2>{t("邀请新用户")}</h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const id = create(name, note);
                  if (id) {
                    transitionView(() => setCreatedId(id), "step");
                  }
                }}
              >
                <label>
                  {t("用户称呼")}
                  <input
                    name="memberName"
                    autoComplete="off"
                    required
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  {t("备注（选填）")}
                  <textarea
                    aria-label={t("备注（选填）")}
                    name="memberNote"
                    maxLength={200}
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                <button className="primary" type="submit">
                  {t("生成邀请二维码")}
                </button>
              </form>
            </section>
          )}
        </>
      ) : selected ? (
        <MemberEditor
          key={selected.id}
          member={selected}
          update={update}
          archive={archive}
          close={() => transitionView(() => setSelectedId(null), "step")}
        />
      ) : (
        <section className="communityMembers">
          <label className="communitySearch">
            <span className="srOnly">{t("搜索用户")}</span>
            <input
              type="search"
              placeholder={t("搜索称呼或备注")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div
            className="communityFilters"
            role="group"
            aria-label={t("用户状态")}
          >
            {[
              ["active", "全部"],
              ["invited", "待登记"],
              ["joined", "已登记"],
              ["archived", "已归档"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <p className="communityCount">
            {t("用户人数")} · {visible.length}
          </p>
          {visible.length ? (
            <ul className="communityMemberList">
              {visible.map((member) => (
                <li key={member.id}>
                  <div className="communityMemberHeading">
                    <span className="communityAvatar" aria-hidden="true">
                      {Array.from(member.name)[0]}
                    </span>
                    <div>
                      <h2>{member.name}</h2>
                      <span className="communityStatus">
                        {t(status(member))}
                      </span>
                    </div>
                  </div>
                  {member.note && (
                    <p className="communityMemberNote">{member.note}</p>
                  )}
                  <div className="communityMemberFooter">
                    <span>
                      {t("邀请于")} {date(member.createdAt)}
                    </span>
                    <button
                      className="secondary"
                      type="button"
                      onClick={() =>
                        transitionView(() => setSelectedId(member.id), "step")
                      }
                    >
                      {t("查看用户")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="communityEmpty">
              <Icon name="community" size={40} />
              <h2>{t(search ? "没有找到匹配的用户" : "这里还没有用户")}</h2>
              {!search && filter === "active" && (
                <a className="primary" href="#/community">
                  {t("邀请用户")}
                </a>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
