import { useFormState } from "./useFormState";
import type { EmployerAccount } from "../domain/types";
import { useI18n } from "./I18n";
import { BackLink, PageTitle, Icon } from "./components";

export function BecomeEmployer({
  account,
  save,
}: {
  account?: EmployerAccount;
  save: (value: Omit<EmployerAccount, "id">) => boolean;
}) {
  const { t } = useI18n();
  const draft = useFormState({
    name: account?.name ?? "",
    contactName: account?.contactName ?? "",
    location: account?.location ?? "",
  });
  const { name, contactName, location } = draft.value;
  const setName = (name: string) => draft.update((old) => ({ ...old, name }));
  const setContactName = (contactName: string) =>
    draft.update((old) => ({ ...old, contactName }));
  const setLocation = (location: string) =>
    draft.update((old) => ({ ...old, location }));
  return (
    <div className="narrow becomeEmployer">
      <BackLink href="#/employers">{t("返回雇主中心")}</BackLink>
      <PageTitle title={t(account ? "雇主资料" : "成为雇主")} />

      <form
        className="formPanel"
        onSubmit={(e) => {
          e.preventDefault();
          save({ name, contactName, location });
        }}
      >
        <div className="employerFormMark" aria-hidden="true">
          <Icon name="community" size={36} />
        </div>
        <label>
          {t("雇主名称")}
          <input
            name="businessName"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("店铺、作坊或个人称呼")}
          />
        </label>
        <label>
          {t("联系人称呼")}
          <input
            name="contactName"
            required
            maxLength={80}
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
          />
        </label>
        <label>
          {t("所在区域")}
          <input
            name="businessLocation"
            required
            maxLength={80}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={t("例如：苏州 · 姑苏区")}
          />
        </label>

        <div className="formActions">
          <button className="primary" type="submit">
            {t("保存，进入雇主中心")}
          </button>
        </div>
      </form>
    </div>
  );
}
