import { I18nProvider } from "../ui/I18n";
import { SeniorGigs } from "../ui/SeniorGigs";
export default function Page() {
  return (
    <I18nProvider>
      <SeniorGigs />
    </I18nProvider>
  );
}
