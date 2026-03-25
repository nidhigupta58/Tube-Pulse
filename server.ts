import express from "express";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const youtube = google.youtube("v3");
const API_KEY = process.env.YOUTUBE_API_KEY;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/youtube/channel", async (req, res) => {
    const { identifier } = req.query;

    if (!identifier || typeof identifier !== "string") {
      return res.status(400).json({ error: "Channel identifier is required" });
    }

    if (!API_KEY) {
      return res.status(500).json({ error: "YOUTUBE_API_KEY is not configured" });
    }

    try {
      let channelId = "";

      // Simple parsing for common YouTube URL formats
      if (identifier.includes("youtube.com/channel/")) {
        channelId = identifier.split("youtube.com/channel/")[1].split("/")[0].split("?")[0];
      } else if (identifier.includes("youtube.com/@")) {
        const handle = "@" + identifier.split("youtube.com/@")[1].split("/")[0].split("?")[0];
        const searchRes = await youtube.search.list({
          key: API_KEY,
          part: ["snippet"],
          q: handle,
          type: ["channel"],
          maxResults: 1,
        });
        channelId = searchRes.data.items?.[0]?.snippet?.channelId || "";
      } else if (identifier.startsWith("UC")) {
        channelId = identifier;
      } else {
        // Try searching by handle/name if it's not a clear ID or URL
        const searchRes = await youtube.search.list({
          key: API_KEY,
          part: ["snippet"],
          q: identifier,
          type: ["channel"],
          maxResults: 1,
        });
        channelId = searchRes.data.items?.[0]?.snippet?.channelId || "";
      }

      if (!channelId) {
        return res.status(404).json({ error: "Channel not found" });
      }

      // Get channel details
      const channelRes = await youtube.channels.list({
        key: API_KEY,
        part: ["snippet", "statistics", "contentDetails", "brandingSettings"],
        id: [channelId],
      });

      const channel = channelRes.data.items?.[0];
      if (!channel) {
        return res.status(404).json({ error: "Channel data not found" });
      }

      // Get recent videos
      const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
      let recentVideos: any[] = [];
      if (uploadsPlaylistId) {
        const playlistItemsRes = await youtube.playlistItems.list({
          key: API_KEY,
          part: ["snippet", "contentDetails"],
          playlistId: uploadsPlaylistId,
          maxResults: 10,
        });
        
        const videoIds = playlistItemsRes.data.items?.map(item => item.contentDetails?.videoId).filter(Boolean) as string[];
        
        if (videoIds.length > 0) {
          const videosRes = await youtube.videos.list({
            key: API_KEY,
            part: ["snippet", "statistics", "contentDetails"],
            id: videoIds,
          });
          recentVideos = videosRes.data.items || [];
        }
      }

      res.json({
        channel: {
          id: channel.id,
          title: channel.snippet?.title,
          description: channel.snippet?.description,
          customUrl: channel.snippet?.customUrl,
          publishedAt: channel.snippet?.publishedAt,
          thumbnails: channel.snippet?.thumbnails,
          statistics: channel.statistics,
          branding: channel.brandingSettings,
        },
        recentVideos: recentVideos.map(v => ({
          id: v.id,
          title: v.snippet?.title,
          publishedAt: v.snippet?.publishedAt,
          thumbnails: v.snippet?.thumbnails,
          statistics: v.statistics,
          duration: v.contentDetails?.duration,
        })),
      });
    } catch (error: any) {
      console.error("YouTube API Error:", error);
      res.status(500).json({ error: error.message || "Failed to fetch YouTube data" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
