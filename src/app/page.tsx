import { I18nProvider } from "../ui/I18n";
import { SeniorGigs } from "../ui/SeniorGigs";
import { AppViewport } from "../ui/AppViewport";
export default function Page() {
  return (
    <AppViewport>
      <I18nProvider>
        <SeniorGigs />
      </I18nProvider>
    </AppViewport>
  );
}
