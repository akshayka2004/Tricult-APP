-- Only one event edition can be the one shown publicly.
CREATE UNIQUE INDEX "Event_single_current" ON "Event" ("isCurrent") WHERE "isCurrent";
