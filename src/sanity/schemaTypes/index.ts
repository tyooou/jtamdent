import { about } from "./about";
import { landingVideo } from "./landingVideo";
import { metric } from "./metric";
import { photo } from "./photo";
import { profile } from "./profile";
import { recentWork } from "./recentWork";
import { subscriber } from "./subscriber";
import { unsubscribe } from "./unsubscribe";
import { video } from "./video";

export const schemaTypes = [photo, video, recentWork, landingVideo, metric, about, profile, subscriber, unsubscribe];

/** Document types edited as a single document with a fixed ID. */
export const SINGLETON_TYPES = new Set(["about", "profile"]);
