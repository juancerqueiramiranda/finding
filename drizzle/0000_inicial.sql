CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"place_id" text NOT NULL,
	"name" text NOT NULL,
	"segment" text NOT NULL,
	"primary_type" text,
	"neighborhood" text,
	"city" text,
	"state" text,
	"country" text,
	"address" text,
	"lat" double precision,
	"lng" double precision,
	"phone" text,
	"website" text,
	"google_maps_uri" text,
	"rating" real,
	"rating_count" integer,
	"site_status" text DEFAULT 'pendente' NOT NULL,
	"https" boolean,
	"emails" text[] DEFAULT '{}' NOT NULL,
	"instagram" text,
	"facebook" text,
	"score" integer DEFAULT 0 NOT NULL,
	"band" text DEFAULT 'baixa' NOT NULL,
	"status" text DEFAULT 'novo' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leads_place_id_unique" UNIQUE("place_id")
);
--> statement-breakpoint
CREATE TABLE "saved_searches" (
	"id" serial PRIMARY KEY NOT NULL,
	"segment" text NOT NULL,
	"country" text NOT NULL,
	"state" text,
	"city" text,
	"neighborhood" text,
	"active" boolean DEFAULT true NOT NULL,
	"last_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage" (
	"month" text PRIMARY KEY NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL
);
