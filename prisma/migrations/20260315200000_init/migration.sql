CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'COACH', 'EXTERNAL');
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'APPROVED', 'DENIED', 'CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'PAID');
CREATE TYPE "PaymentMethod" AS ENUM ('VENMO');

CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "role" "UserRole" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "organization" TEXT,
    "is_crush_team" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "fields" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "priority_rank" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fields_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "booking_types" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "play_duration_minutes" INTEGER NOT NULL,
    "buffer_after_minutes" INTEGER NOT NULL,
    "total_hold_minutes" INTEGER NOT NULL,
    "price_cents" INTEGER NOT NULL,
    "is_external_allowed" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_types_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_types_duration_check" CHECK ("play_duration_minutes" > 0),
    CONSTRAINT "booking_types_buffer_check" CHECK ("buffer_after_minutes" >= 0),
    CONSTRAINT "booking_types_total_hold_check" CHECK ("total_hold_minutes" >= "play_duration_minutes")
);

CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "team_id" UUID,
    "requested_by_user_id" UUID NOT NULL,
    "booking_type_id" UUID NOT NULL,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "play_end_at" TIMESTAMPTZ(6) NOT NULL,
    "end_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "payment_method" "PaymentMethod",
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_by_user_id" UUID,
    "approved_at" TIMESTAMPTZ(6),

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bookings_play_window_check" CHECK ("play_end_at" > "start_at"),
    CONSTRAINT "bookings_hold_window_check" CHECK ("end_at" > "play_end_at")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "teams_organization_idx" ON "teams"("organization");
CREATE UNIQUE INDEX "fields_name_key" ON "fields"("name");
CREATE INDEX "fields_is_active_priority_rank_idx" ON "fields"("is_active", "priority_rank");
CREATE UNIQUE INDEX "booking_types_code_key" ON "booking_types"("code");
CREATE INDEX "booking_types_is_active_code_idx" ON "booking_types"("is_active", "code");
CREATE INDEX "bookings_field_id_status_start_at_idx" ON "bookings"("field_id", "status", "start_at");
CREATE INDEX "bookings_status_start_at_idx" ON "bookings"("status", "start_at");
CREATE INDEX "bookings_team_id_start_at_idx" ON "bookings"("team_id", "start_at");
CREATE INDEX "bookings_requested_by_user_id_created_at_idx" ON "bookings"("requested_by_user_id", "created_at");

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_field_id_fkey"
    FOREIGN KEY ("field_id") REFERENCES "fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_team_id_fkey"
    FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_requested_by_user_id_fkey"
    FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_approved_by_user_id_fkey"
    FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_booking_type_id_fkey"
    FOREIGN KEY ("booking_type_id") REFERENCES "booking_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- This constraint is the final race-condition-safe source of truth for conflict
-- protection. Only APPROVED bookings are checked, and they are checked using the
-- full held interval start_at -> end_at so the post-event buffer is protected too.
-- Future admin overrides should be designed as explicit workflow/state changes,
-- not by weakening or dropping this constraint.
ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_no_overlap_approved"
    EXCLUDE USING GIST (
        "field_id" WITH =,
        tstzrange("start_at", "end_at", '[)') WITH &&
    )
    WHERE ("status" = 'APPROVED');
