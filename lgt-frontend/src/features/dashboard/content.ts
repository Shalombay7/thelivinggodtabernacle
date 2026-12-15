export type MediaItem = {
  title: string;
  type: "Audio" | "Video";
  status: "Published" | "Review" | "Draft";
  audience: string;
  plays: string;
  source: string;
};
