import { NextRequest, NextResponse } from "next/server";

const API_URL = "https://apis.roblox.com/toolbox-service/v2/assets:search";

const categoryTerms: Record<string, string> = {
  Todos: "Roblox Luau library",
  Frameworks: "Roblox Luau framework",
  Utilities: "Roblox Luau utility library",
  Networking: "Roblox Luau networking",
  UI: "Roblox Luau UI library",
  ECS: "Roblox Luau ECS",
  Promises: "Roblox Luau Promise",
  Other: "Roblox Luau library",
};

const officialCreators: Record<string, string[]> = {
  Knit: ["sleitnick"],
  ProfileService: ["madstudioroblox"],
  ProfileStore: ["madstudioroblox"],
  Nevermore: ["quenty"],
  Janitor: ["howmanysmall"],
  Trove: ["sleitnick"],
  ByteNet: ["ffrostflame"],
  Fusion: ["dphfox"],
  Matter: ["evaera"],
  Promise: ["evaera"],
};

export async function GET(request: NextRequest) {
  const apiKey = process.env.ROBLOX_CREATOR_STORE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "A chave ROBLOX_CREATOR_STORE_API_KEY ainda não foi configurada no servidor." },
      { status: 503 },
    );
  }

  const params = request.nextUrl.searchParams;
  const category = params.get("category") || "Frameworks";
  const query = (params.get("q") || "").trim().slice(0, 100);
  const pageToken = params.get("pageToken");

  if (!(category in categoryTerms)) {
    return NextResponse.json({ error: "Categoria inválida." }, { status: 400 });
  }

  const upstream = new URL(API_URL);
  upstream.searchParams.set("searchCategoryType", "Model");
  upstream.searchParams.set("query", query || categoryTerms[category]);
  upstream.searchParams.set("maxPageSize", "50");
  upstream.searchParams.set("searchView", "Full");
  upstream.searchParams.set("includeOnlyVerifiedCreators", "false");
  if (pageToken) upstream.searchParams.set("pageToken", pageToken);

  try {
    const response = await fetch(upstream, {
      headers: { "x-api-key": apiKey, Accept: "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      const details = await response.text();
      return NextResponse.json(
        { error: response.status === 401 || response.status === 403
          ? "A Roblox recusou a chave. Confira as permissões da API Creator Store."
          : response.status === 429
            ? "Limite de consultas da Roblox atingido. Tente novamente em instantes."
            : "A pesquisa no Creator Store falhou.", details: details.slice(0, 500) },
        { status: response.status === 429 ? 429 : 502 },
      );
    }

    const payload = await response.json();
    const assets = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.items)
        ? payload.items
        : Array.isArray(payload.results)
          ? payload.results
          : [];

    const items = assets.map((entry: any) => {
      const asset = entry.asset || entry;
      const creator = entry.creator || asset.creator || {};
      const name = String(asset.name || entry.name || "Asset Roblox");
      const creatorName = String(creator.name || entry.creatorName || "Criador desconhecido");
      const expected = Object.entries(officialCreators).find(([library]) =>
        name.toLowerCase().includes(library.toLowerCase()),
      )?.[1] || [];
      const isOriginal = expected.some((candidate) =>
        candidate.toLowerCase() === creatorName.toLowerCase(),
      );

      return {
        id: String(asset.id || entry.id || ""),
        name,
        description: String(asset.description || entry.description || ""),
        creatorName,
        creatorVerified: creator.verified === true,
        isOriginal,
        category,
        url: asset.id || entry.id
          ? `https://create.roblox.com/store/asset/${asset.id || entry.id}`
          : "https://create.roblox.com/store",
      };
    }).filter((item: { id: string }) => item.id);

    return NextResponse.json({
      items,
      nextPageToken: payload.nextPageToken || null,
      source: "Roblox Creator Store",
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ error: "Não foi possível conectar ao Creator Store da Roblox." }, { status: 502 });
  }
}
