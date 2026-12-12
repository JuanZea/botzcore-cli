// The contract between botzcore and a plugin's part for the page: what a plugin gives the app, and what the app
// gives it. All a plugin has of the page is this. Written the same in the CLI plugins are made with
// (@botzcore/cli, kit/ui.ts): what is said here is not to change under them, and where it must, `speaks` goes up.

/** The contract, as this app speaks it. */
export const speaks = 3;

/** One of the person's machines, as a plugin is told of it. */
export type Machine = {
	id: string;
	name: string;
	/** The one the page is on. */
	here: boolean;
	/**
	 * The one the data of the environment are on, which has running the program of each plugin on in it: one that
	 * stays, listening for something, is to be told things there, and not on another machine, where a second one would
	 * be started.
	 */
	keeps?: boolean;
};

/** Of which kind a store is: one that speaks libSQL, for the bases of their data, or one that speaks S3, for a copy of their files. */
export type Kind = 'libsql' | 's3';

/** A store a plugin put somewhere for a person, as botzcore has it written down: never what it is asked with. */
export type Store = {
	kind: Kind;
	/** Where it answers, and what the person calls it. */
	url: string;
	name: string;
	/** A part of their data is in it now. */
	used: boolean;
};

/**
 * How one of the person's machines is reached besides through botzcore: the port of its door, once it is open, and
 * the address a plugin put that door at, once it says so. One for each machine, whichever plugin put it there.
 */
export type Route = { machine: string; port?: number; url?: string };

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
	 * The stores of the person's own that this plugin put somewhere, one of each kind at most: where a part of their
	 * data can be kept that is none of their machines. One that speaks libSQL over HTTP keeps bases; one that speaks
	 * S3 (its address naming its bucket in its path, its secret `{"key", "secret", "region"}` in JSON) keeps a copy of the files, which live on a machine.
	 * Written down, one of libSQL is one more place a part of their data can be moved to, moving it being botzcore's and
	 * the person's to ask for; one of S3 has each engine keep a copy of the files there from then on.
	 */
	stores: {
		list(): Promise<Store[]>;
		/** Writes one down, in place of this plugin's of that kind. Rejects, in words for the person, where botzcore would not. */
		settle(store: { kind: Kind; url: string; secret: string; name: string }): Promise<Store[]>;
		/** Lets go of this plugin's of that kind. Rejects, in words for the person, while a part of their data is in it. */
		unsettle(kind: Kind): Promise<Store[]>;
	};
	/**
	 * How the person's machines are reached besides through botzcore: one that a plugin carries to from elsewhere, as
	 * their private network, is tried there first by their pages, and through botzcore where that does not answer.
	 * botzcore still says who is let in, there as everywhere. Each rejects, in words for the person, where that machine
	 * does not answer or would not.
	 */
	routes: {
		/** How that machine is reached now. */
		look(machine: string): Promise<Route>;
		/**
		 * Opens that machine's door, and says its port: a port of that machine, apart from its engine's own, where all
		 * that comes is taken to be from afar and has to show botzcore's word. It is what a plugin carries to from
		 * elsewhere, never the engine's own port, which lets in whatever is on that machine. Open already, as it is.
		 */
		door(machine: string): Promise<Route>;
		/** Writes down where the plugin put that door: the root of a host, over https (`https://pc.example.ts.net`). */
		settle(machine: string, url: string): Promise<Route>;
		/** Forgets where it is, and closes its door. */
		unsettle(machine: string): Promise<Route>;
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
