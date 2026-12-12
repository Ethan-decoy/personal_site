import { type CSSProperties, useEffect, useState } from "react";
import { useI18n } from "../i18n";
import type { Theme } from "../themes";
import "./contact.css";

const TYPE_SPEED_MS = 20;
const TYPE_PUNCTUATION_PAUSE_MS = 36;
const TYPE_START_DELAY_MS = 460;

const email = "decoy.thievish318@passinbox.com";
const profile = "github.com/Ethan-decoy";
const channels = [
	{
		label: "contact.email",
		value: email,
		href: `mailto:${email}`,
		external: false,
	},
	{
		label: "contact.github",
		value: profile,
		href: `https://${profile}`,
		external: true,
	},
] as const;

function nextCharacterDelay(character: string): number {
	return /[./@-]/.test(character) ? TYPE_PUNCTUATION_PAUSE_MS : TYPE_SPEED_MS;
}

function TypingText({ text }: { text: string }) {
	const [visible, setVisible] = useState(0);

	useEffect(() => {
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		if (reduced.matches) {
			setVisible(text.length);
			return;
		}
		let timer: number;
		let index = 0;
		const reveal = () => {
			index++;
			setVisible(index);
			if (index < text.length)
				timer = window.setTimeout(reveal, nextCharacterDelay(text[index - 1]));
		};
		const finish = () => {
			window.clearTimeout(timer);
			setVisible(text.length);
		};
		timer = window.setTimeout(reveal, TYPE_START_DELAY_MS);
		reduced.addEventListener("change", finish, { once: true });
		return () => {
			window.clearTimeout(timer);
			reduced.removeEventListener("change", finish);
		};
	}, [text]);

	const caretVisible = visible > 0 && visible < text.length;

	return (
		<span aria-hidden="true" className="contact-typing-line">
			{text.slice(0, visible)}
			<span
				className="contact-typing-caret"
				data-visible={caretVisible ? "true" : "false"}
			/>
		</span>
	);
}

export default function ContactPage({ theme }: { theme: Theme }) {
	const { t } = useI18n();
	const contactStyle = {
		"--contact-text": theme.text,
		"--contact-text-sec": theme.textSec,
		"--contact-accent": theme.accent,
		"--contact-accent-hover": theme.accentHover,
		"--contact-border": theme.border,
	} as CSSProperties;

	return (
		<section
			aria-labelledby="contact-heading"
			className="contact-page"
			style={contactStyle}
		>
			<div className="page-frame">
				<div className="contact-composition">
					<header className="contact-page-heading">
						<h1 id="contact-heading">{t("contact.title")}</h1>
					</header>

					<div className="contact-body">
						<p className="contact-intro">{t("contact.desc")}</p>

						<ul className="contact-channels">
							{channels.map((item) => (
								<li key={item.href}>
									<a
										aria-label={`${t(item.label)}: ${item.value}`}
										className="contact-channel"
										href={item.href}
										rel={item.external ? "noreferrer" : undefined}
										target={item.external ? "_blank" : undefined}
									>
										<span className="contact-channel-label">
											{t(item.label)}
										</span>
										<span className="contact-channel-value">
											<TypingText text={item.value} />
										</span>
									</a>
								</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</section>
	);
}
