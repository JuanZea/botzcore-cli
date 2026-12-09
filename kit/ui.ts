// The contract between botzcore and a plugin's part for the page: what a plugin gives the app, and what the app
// gives it. All a plugin has of the page is this. Written the same in the CLI plugins are made with
// (@botzcore/cli, kit/ui.ts): what is said here is not to change under them, and where it must, `speaks` goes up.

/** The contract, as this app speaks it. */
export const speaks = 1;

/** One of the person's machines, as a plugin is told of it. */
export type Machine = { id: string; name: string; /** The one the page is on. */ here: boolean };

/** How the store a plugin put somewhere for a person stands, as botzcore has it written down. */
export type Stands = {
	/** Where it answers and what the person calls it, when this plugin put one. */
	url?: string;
	name?: string;
	/** They have one already, of another plugin: one at most. */
	taken: boolean;
	/** Their data are in it now. */
	data: boolean;
};

/** What the app gives a plugin's part: the little it can ask of botzcore, the same for every plugin. */
export type Kit = {
	speaks: number;
	plugin: { id: string; name: string; version: string };
	/** Those of the person's machines that answer now: where its own program can be told something. */
	machines(): Machine[];
	/**
	 * Hands something to its own program on one of those machines, and gives what it answers: botzcore carries both
	 * and reads neither. Rejects, in words for the person, where it could not be handed over or was not answered.
	 */
	tell(machine: string, said: unknown): Promise<unknown>;
	/**
	 * A store of the person's own that is none of their machines, where their data can be kept: anything that
	 * answers, at an address and asked with a secret, what any place that keeps them answers. Written down, it is
	 * one more place their data can be moved to; moving them is botzcore's, and the person's to ask for.
	 */
	house: {
		stands(): Promise<Stands>;
		/** Rejects, in words for the person, where botzcore would not write it down. */
		settle(place: { url: string; secret: string; name: string }): Promise<Stands>;
		/** Rejects, in words for the person, while their data are there. */
		unsettle(): Promise<Stands>;
	};
	/** Something of its own that the plugin keeps of the person, by a name of its choosing. */
	kept: {
		get(name: string): Promise<string | undefined>;
		put(name: string, value: string): Promise<void>;
		drop(name: string): Promise<void>;
	};
	/** Takes the whole page, at an address of its own under its name (`/plugin/<id>/<path>`). */
	open(path?: string): void;
	/** Gives the page back: to where it was opened from. */
	close(): void;
	/** Goes somewhere else in botzcore, by its address. */
	go(href: string): void;
	/** Says that something botzcore keeps for it changed, for the rest of the page to ask again. */
	changed(): void;
};

/**
 * One part of a plugin for the page: given a box that is its own to draw in as it likes, and the kit. `path` is
 * what its address says after its name, where it has the whole page. What it gives back undoes what it did.
 */
export type Part = (into: HTMLElement, kit: Kit, path: string) => void | (() => void);

/** What a plugin has for the page, which its module gives as its default: its box among the plugins, and its whole page. */
export type Parts = { tile?: Part; page?: Part };
