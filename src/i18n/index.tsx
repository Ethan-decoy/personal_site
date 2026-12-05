import {
	type ReactNode,
	createContext,
	useContext,
	useEffect,
	useState,
} from "react";
import { dict, type DictKey, type Locale } from "./dict";

const I18nContext = createContext<{
	locale: Locale;
	t: (key: DictKey) => string;
	setLocale: (l: Locale) => void;
}>({
	locale: "zh",
	t: (key) => key,
	setLocale: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }): ReactNode {
	const [locale, setLocale] = useState<Locale>(() => {
		if (typeof navigator !== "undefined") {
			const langs = [navigator.language, ...(navigator.languages || [])];
			if (langs.some((l) => l.startsWith("zh"))) return "zh";
			return "en";
		}
		return "zh";
	});
	useEffect(() => {
		document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
	}, [locale]);
	const t = (key: DictKey) => dict[key][locale] ?? dict[key].zh;

	return (
		<I18nContext.Provider value={{ locale, t, setLocale }}>
			{children}
		</I18nContext.Provider>
	);
}

export function useI18n() {
	return useContext(I18nContext);
}

export type { Locale, DictKey };
