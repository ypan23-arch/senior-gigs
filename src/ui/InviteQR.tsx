import { displayName } from "./displayName";
import { useI18n } from "./I18n";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Image from "next/image";
import { platform } from "../services/platform";
import { PageTitle } from "./components";
import { ImageSlot } from "./ImageSlot";
import { defaultUserImage } from "../config/imagery";
export function InviteQR({
  name: rawName,
  photo,
}: {
  name: string;
  photo?: string | null;
}) {
  const name = displayName(rawName);
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const link = platform.makeInvitationLink(name);
    QRCode.toDataURL(link, {
      width: 768,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((value) => {
        if (active) setCode(value);
      })
      .catch(() => {
        if (active) setError("二维码生成失败，请刷新重试。");
      });
    return () => {
      active = false;
    };
  }, [name]);
  return (
    <div className="narrow invitePage">
      <PageTitle title={t("邀请朋友")} />
      <section className="qrCard">
        <div className="invitationHeading">
          <ImageSlot
            asset={photo ? { src: photo, alt: "我的照片" } : defaultUserImage}
            className="invitationPhoto"
          />
          <h2>
            {t(name)}
            {t("的邀请")}
          </h2>
        </div>
        {t(
          code ? (
            <Image
              unoptimized
              className="inviteQR"
              src={code}
              width="280"
              height="280"
              alt={t("朋友邀请二维码")}
            />
          ) : (
            <p role="status">{t(error || "正在生成二维码…")}</p>
          ),
        )}
        {t(
          code && (
            <a
              className="primary fullWidth"
              href={code}
              download="Senior-Gigs-邀请.png"
            >
              {t("保存二维码")}
            </a>
          ),
        )}
      </section>
    </div>
  );
}
