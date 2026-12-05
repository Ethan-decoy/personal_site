import {
	createContext,
	useContext,
	useState,
	useEffect,
	type ReactNode,
} from "react";
import type { ThemeMode } from "./themes";

const STORAGE_KEY = "theme-mode";

const ThemeModeContext = createContext<{
	mode: ThemeMode;
	setMode: (m: ThemeMode) => void;
}>({
	mode: "light",
	setMode: () => {},
});

export function ThemeModeProvider({ children }: { children: ReactNode }) {
	const [mode, setModeState] = useState<ThemeMode>(() => {
		try {
			const stored = window.localStorage.getItem(STORAGE_KEY);
			if (stored === "dark" || stored === "light") return stored;
		} catch {
			// Site settings may be blocked or unavailable.
		}
		return "light";
	});

	useEffect(() => {
		try {
			window.localStorage.setItem(STORAGE_KEY, mode);
		} catch {
			// The in-memory preference still applies for this visit.
		}
	}, [mode]);

	return (
		<ThemeModeContext.Provider value={{ mode, setMode: setModeState }}>
			{children}
		</ThemeModeContext.Provider>
	);
}

export function useThemeMode() {
	return useContext(ThemeModeContext);
}
