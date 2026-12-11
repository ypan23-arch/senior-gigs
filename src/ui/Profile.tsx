import { displayName } from "./displayName";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { User, WorkerProfile } from "../domain/types";
import {
  certificateOptions,
  emptyProfile,
  profileForEditing,
} from "../domain/profile";
import { useI18n } from "./I18n";
import { BackLink, PageTitle } from "./components";
import { defaultUserImage } from "../config/imagery";
import { useFormState } from "./useFormState";

export function Profile({
  user,
  onboarding,
  save,
}: {
  user: User;
  onboarding: boolean;
  save: (name: string, profile: WorkerProfile) => boolean;
}) {
  const { t } = useI18n();
  const draft = useFormState({
    name: displayName(user.name),
    profile: profileForEditing(user.profile ?? emptyProfile()),
  });
  const { name, profile } = draft.value;
  const setName = (name: string) => draft.update((old) => ({ ...old, name }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  const update = <K extends keyof WorkerProfile>(
    key: K,
    value: WorkerProfile[K],
  ) =>
    draft.update((old) => ({
      ...old,
      profile: { ...old.profile, [key]: value },
    }));
  const loadPhoto = async (file?: File) => {
    if (!file) return;
    const current = ++request.current;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 8 * 1024 * 1024
    ) {
      setError("请选择 8MB 以内的 JPG、PNG 或 WebP 照片。");
      setBusy(false);
      return;
    }
    setError("");
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const photo = new window.Image();
      photo.src = url;
      await photo.decode();
      if (photo.naturalWidth > 12000 || photo.naturalHeight > 12000)
        throw new Error("size");
      const ratio = Math.min(
        1,
        384 / Math.max(photo.naturalWidth, photo.naturalHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * ratio));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.82);
      if (data.length > 600_000) throw new Error("size");
      if (current === request.current) update("photo", data);
    } catch {
      if (current === request.current) setError("这张照片无法读取，请换一张。");
    } finally {
      URL.revokeObjectURL(url);
      if (current === request.current) setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  return (
    <div className="narrow profilePage">
      {!onboarding && <BackLink />}
      <PageTitle title={t("我的资料")} />

      <form
        className="formPanel"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) {
            setNameError(true);
            nameInput.current?.focus();
            nameInput.current?.scrollIntoView({ block: "center" });
            return;
          }
          if (!busy) save(name, profile);
        }}
      >
        <div className="profilePhotoRow">
          <Image
            className="profilePhoto"
            src={profile.photo ?? defaultUserImage.src}
            style={{
              objectPosition: profile.photo
                ? "center"
                : defaultUserImage.position,
            }}
            unoptimized
            width={104}
            height={104}
            alt={t("我的照片")}
          />
          <div>
            <label className="secondary photoUpload">
              {t("换一张照片")}
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="srOnly"
                onChange={(e) => void loadPhoto(e.target.files?.[0])}
              />
            </label>
            {profile.photo && (
              <button
                type="button"
                className="textLink removePhoto"
                onClick={() => {
                  request.current++;
                  setBusy(false);
                  update("photo", null);
                }}
              >
                {t("移除照片")}
              </button>
            )}
          </div>
        </div>
        {busy && <p role="status">{t("正在处理照片…")}</p>}
        {error && (
          <p role="alert" className="errorText">
            {t(error)}
          </p>
        )}
        <label>
          {t("您的称呼")}
          <input
            ref={nameInput}
            autoComplete="nickname"
            aria-invalid={nameError || undefined}
            aria-describedby={nameError ? "profile-name-error" : undefined}
            required
            maxLength={24}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(false);
            }}
          />
          {nameError && (
            <span id="profile-name-error" className="errorText" role="alert">
              {t("请填写 1–24 字的称呼，可使用化名。")}
            </span>
          )}
        </label>
        <div className="formGrid">
          <label>
            {t("年龄")}
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="120"
              step="1"
              placeholder={t("例如：62")}
              value={profile.age ?? ""}
              onChange={(e) =>
                update(
                  "age",
                  e.target.value === "" ? null : e.target.valueAsNumber,
                )
              }
            />
          </label>
          <label>
            {t("性别")}
            <select
              value={profile.gender}
              onChange={(e) =>
                update("gender", e.target.value as WorkerProfile["gender"])
              }
            >
              <option value="">{t("请选择")}</option>
              <option value="female">{t("女")}</option>
              <option value="male">{t("男")}</option>
              <option value="other">{t("其他")}</option>
            </select>
          </label>
        </div>
        <label>
          {t("做过什么工作")}
          <textarea
            rows={3}
            maxLength={300}
            value={profile.experience}
            onChange={(e) => update("experience", e.target.value)}
            placeholder={t("如：做过纺织、保洁、餐饮、开车。没有经验也可以。")}
          />
        </label>
        <fieldset>
          <legend>{t("常用证件")}</legend>
          <p className="hint">{t("有且在有效期内再勾选，不用上传。")}</p>
          <div className="certificateGrid">
            {certificateOptions.map((c) => (
              <label className="checkRow" key={c}>
                <input
                  type="checkbox"
                  checked={profile.certificates.includes(c)}
                  onChange={(e) =>
                    update(
                      "certificates",
                      e.target.checked
                        ? [...profile.certificates, c]
                        : profile.certificates.filter((v) => v !== c),
                    )
                  }
                />
                {t(c)}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          {t("其他证书或手艺")}
          <input
            maxLength={200}
            value={profile.otherCertificates}
            onChange={(e) => update("otherCertificates", e.target.value)}
            placeholder={t("如：焊工证、叉车证、安全员证；缝纫、修理")}
          />
        </label>
        <div className="formActions">
          <button type="submit" className="primary" disabled={busy}>
            {t(onboarding ? "保存，继续选工作偏好" : "保存资料")}
          </button>
        </div>
      </form>
    </div>
  );
}
