import { supabase } from "./supabase";

/**
 * Convert image URL to base64 data URL
 */
async function imageToBase64(url) {
  if (!url) return null;

  try {
    const response = await fetch(url);
    if (!response.ok) return null;

    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

const CSS_STYLES = `
  body {
    font-family: Georgia, serif;
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
    line-height: 1.6;
    position: relative;
  }
  @media (max-width: 600px) {
    body {
      padding: 10px;
    }
  }
  .export-date {
    position: absolute;
    top: 10px;
    right: 10px;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.4);
  }
  h1 {
    text-align: center;
    border-bottom: 2px solid #333;
    padding-bottom: 10px;
  }
  h2 {
    margin-top: 20px;
    margin-bottom: 10px;
    color: #333;
    clear: both;
  }
  .author-section {
    overflow: hidden;
  }
  .author-image {
    float: left;
    width: 120px;
    height: 120px;
    object-fit: cover;
    margin: 5px 15px 0 0;
    border-radius: 8px;
  }
  .bio {
    color: #555;
    margin: 0 0 8px;
  }
  .no-bio {
    color: #999;
    font-style: italic;
  }
  h4 {
    margin: 15px 0 5px 0;
    color: #666;
    clear: both;
  }
  ul {
    margin: 0;
    padding-left: 20px;
  }
  li {
    margin: 3px 0;
  }
  a {
    color: #0066cc;
  }
  hr {
    margin: 30px 0;
    border: none;
    border-top: 1px solid #ddd;
    clear: both;
  }
`;

function generateAuthorHtml(author, displayRank, imageBase64) {
  const songs = author.songs || [];

  const imageHtml = imageBase64
    ? `<img class="author-image" src="${imageBase64}" alt="${author.name}">`
    : "";

  // Split bio into paragraphs on double newlines, single newlines become <br>
  const bioHtml = author.bio
    ? author.bio
        .split(/\n\n+/)
        .map((p) => `<p class="bio">${p.replace(/\n/g, "<br>")}</p>`)
        .join("")
    : '<p class="no-bio">Нема биографије.</p>';

  const songsHtml =
    songs.length > 0
      ? `
      <h4>Обавезна лектира:</h4>
      <ul>
        ${songs
          .map((song) =>
            song.url
              ? `<li><a href="${song.url}" target="_blank">${song.name}</a></li>`
              : `<li>${song.name}</li>`,
          )
          .join("\n        ")}
      </ul>`
      : "";

  // Add trailing dot only for single numbers (e.g., "1." but "2.1" without trailing dot)
  const rankDisplay = String(displayRank).includes(".")
    ? displayRank
    : `${displayRank}.`;

  return `
    <h2>${rankDisplay} ${author.name}</h2>
    <div class="author-section">
      ${imageHtml}
      ${bioHtml}
    </div>
    ${songsHtml}
    <hr>
  `;
}

function generateHtmlDocument(authors, date, imageMap) {
  // Group authors by rank
  const groupedByRank = authors.reduce((acc, author) => {
    if (!acc[author.rank]) acc[author.rank] = [];
    acc[author.rank].push(author);
    return acc;
  }, {});

  // Generate author sections
  const authorsHtml = Object.entries(groupedByRank)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([rank, rankAuthors]) =>
      rankAuthors
        .map((author, index) => {
          const displayRank =
            rankAuthors.length > 1 ? `${rank}.${index + 1}` : rank;
          const imageBase64 = imageMap.get(author.id);
          return generateAuthorHtml(author, displayRank, imageBase64);
        })
        .join(""),
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="sr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Вечна Листа - ${date}</title>
  <style>${CSS_STYLES}</style>
</head>
<body>
  <span class="export-date">Експортовано: ${date}</span>
  <h1>Вечна Листа</h1>
  ${authorsHtml}
</body>
</html>`;
}

function downloadFile(content, filename) {
  const blob = new Blob([content], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportRankingsToHtml(onProgress) {
  const { data: authors, error } = await supabase
    .from("authors")
    .select("*")
    .order("rank", { ascending: true })
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;

  // Convert all images to base64 (in parallel)
  const imageMap = new Map();
  const authorsWithImages = authors.filter((a) => a.image_url);

  let completed = 0;
  const results = await Promise.all(
    authorsWithImages.map(async (author) => {
      const base64 = await imageToBase64(author.image_url);
      completed++;
      if (onProgress) {
        onProgress(completed, authorsWithImages.length);
      }
      return { id: author.id, base64 };
    }),
  );

  for (const { id, base64 } of results) {
    if (base64) {
      imageMap.set(id, base64);
    }
  }

  const date = new Date().toLocaleDateString("sr-RS");
  const html = generateHtmlDocument(authors, date, imageMap);
  const filename = `vecna-lista-${new Date().toISOString().split("T")[0]}.html`;

  downloadFile(html, filename);
}
