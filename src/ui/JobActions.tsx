import { useId, useRef, useState, type ReactNode } from "react";
import { AnimatedDialog } from "./AnimatedDialog";
import { transitionView } from "./viewTransition";
import type { Job, JobApplication } from "../domain/types";
import { useI18n } from "./I18n";

function ActionDialog({
  open,
  title,
  close,
  onExited,
  children,
}: {
  open: boolean;
  title: string;
  close: () => void;
  onExited?: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const { t } = useI18n();
  return (
    <AnimatedDialog
      open={open}
      onRequestClose={close}
      onExited={onExited}
      className="actionDialog"
      aria-labelledby={id}
    >
      <div className="drawerHeading">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className="secondary"
          onClick={close}
          aria-label={t("关闭")}
        >
          ×
        </button>
      </div>
      {children}
    </AnimatedDialog>
  );
}

export function WorkQuestion({
  job,
  accepted = false,
}: {
  job: Job;
  accepted?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const questionInput = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [saveError, setSaveError] = useState(false);
  const storageKey = `senior-gigs.question.v1.${job.id}`;
  const loadSavedQuestion = () => {
    try {
      const value = localStorage.getItem(storageKey);
      setText(value && value.length <= 300 ? value : "");
    } catch {
      setText("");
    }
    setSaveError(false);
  };
  return (
    <>
      <button
        type="button"
        className="secondary fullWidth"
        onClick={() => {
          setSaved(false);
          loadSavedQuestion();
          setOpen(true);
        }}
      >
        {t(accepted ? "有事想商量" : "问问工作情况")}
      </button>
      {
        <ActionDialog
          open={open}
          title={t(accepted ? "有事想商量" : "问问工作情况")}
          close={() => setOpen(false)}
        >
          <h3>{t(job.title)}</h3>

          {saved ? (
            <>
              <p role="status" className="questionSaved">
                {t("问题已保存在这台设备，尚未发送。")}
              </p>
              <p className="savedQuestion">{text}</p>
              <div className="formActions">
                <button
                  className="secondary"
                  onClick={() => transitionView(() => setSaved(false), "step")}
                >
                  {t("修改问题")}
                </button>
                <button className="primary" onClick={() => setOpen(false)}>
                  {t("完成")}
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) {
                  questionInput.current?.setCustomValidity(
                    t("请先写下想问的问题。"),
                  );
                  questionInput.current?.reportValidity();
                } else {
                  try {
                    localStorage.setItem(storageKey, text);
                    setSaveError(false);
                    transitionView(() => setSaved(true), "step");
                  } catch {
                    setSaveError(true);
                  }
                }
              }}
            >
              <div className="questionChoices">
                {(accepted
                  ? ["临时有事，想商量取消", "在哪里集合？", "工钱怎么结？"]
                  : ["这份活具体怎么做？", "能坐着做吗？", "工钱怎么结？"]
                ).map((text) => (
                  <button
                    type="button"
                    className="secondary"
                    key={text}
                    onClick={() => {
                      questionInput.current?.setCustomValidity("");
                      setText(t(text));
                    }}
                  >
                    {t(text)}
                  </button>
                ))}
              </div>
              <label>
                {t("想问什么")}
                <textarea
                  ref={questionInput}
                  required
                  rows={4}
                  maxLength={300}
                  value={text}
                  onChange={(e) => {
                    e.currentTarget.setCustomValidity("");
                    setText(e.target.value);
                  }}
                  onInvalid={(e) =>
                    e.currentTarget.setCustomValidity(t("请先写下想问的问题。"))
                  }
                />
              </label>
              {saveError && (
                <p className="errorText" role="alert">
                  {t("问题未能保存，请重试。")}
                </p>
              )}
              <button type="submit" className="primary fullWidth">
                {t("保存问题")}
              </button>
            </form>
          )}
        </ActionDialog>
      }
    </>
  );
}

export function ApplicationActions({
  job,
  application,
  withdraw,
  compact = false,
}: {
  job: Job;
  application: JobApplication;
  withdraw: (id: string) => boolean;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const pendingWithdrawal = useRef(false);
  if (application.status === "Withdrawn")
    return (
      <div className="applicationActions">
        <p role="status">{t("已撤回。想做这份工作时，可以重新报名。")}</p>
        <a
          className="secondary fullWidth"
          href={`#/jobs/${job.id}/confirm?from=applications`}
        >
          {t("重新报名")}
        </a>
      </div>
    );
  return (
    <div className="applicationActions">
      {!compact && (
        <WorkQuestion job={job} accepted={application.status === "Accepted"} />
      )}
      {application.status !== "Accepted" && (
        <button
          type="button"
          className="textLink withdrawTrigger"
          onClick={() => setConfirming(true)}
        >
          {t("撤回报名")}
        </button>
      )}
      {
        <ActionDialog
          open={confirming}
          title={t("撤回这份报名？")}
          onExited={() => {
            if (pendingWithdrawal.current) {
              pendingWithdrawal.current = false;
              transitionView(() => {
                withdraw(application.id);
              }, "step");
            }
          }}
          close={() => setConfirming(false)}
        >
          <h3>{t(job.title)}</h3>
          <p>
            {t("撤回后就不再等待老板回复，也不用去上工。以后仍可重新报名。")}
          </p>
          <div className="formActions">
            <button className="secondary" onClick={() => setConfirming(false)}>
              {t("保留报名")}
            </button>
            <button
              className="primary"
              onClick={() => {
                pendingWithdrawal.current = true;
                setConfirming(false);
              }}
            >
              {t("确认撤回")}
            </button>
          </div>
        </ActionDialog>
      }
    </div>
  );
}
