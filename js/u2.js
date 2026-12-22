(function () {
    function extrairIdYouTube(url) {
        try {
            const u = new URL(url);
            if (u.hostname.includes("youtu.be")) {
                return u.pathname.replace("/", "").split("/")[0] || null;
            }
            if (u.hostname.includes("youtube.com")) {
                if (u.pathname === "/watch") return u.searchParams.get("v");
                if (u.pathname.startsWith("/embed/")) {
                    return u.pathname.split("/embed/")[1]?.split("/")[0] || null;
                }
                if (u.pathname.startsWith("/shorts/")) {
                    return u.pathname.split("/shorts/")[1]?.split("/")[0] || null;
                }
            }
        } catch (_) {}
        return null;
    }

    function extrairIdGoogleDrive(url) {
        try {
            const u = new URL(url);
            if (!u.hostname.includes("drive.google.com")) return null;
            const match = u.pathname.match(/\/file\/d\/([^/]+)/);
            if (match && match[1]) return match[1];
            return u.searchParams.get("id");
        } catch (_) {}
        return null;
    }

    function obterOuCriarEmbedBox(player) {
        let embedBox = document.getElementById("playerEmbed");
        if (!embedBox && player && player.parentElement) {
            embedBox = document.createElement("div");
            embedBox.id = "playerEmbed";
            embedBox.style.display = "none";
            embedBox.style.width = "100%";
            embedBox.style.aspectRatio = "16 / 9";
            player.parentElement.appendChild(embedBox);
        }
        return embedBox;
    }

    function trocarVideo(caminhoOuUrl) {
        const limpo = (caminhoOuUrl || "").trim();
        if (!limpo) return;

        const player = document.getElementById("meuPlayer");
        const source = document.getElementById("videoSource");
        const embedBox = obterOuCriarEmbedBox(player);

        const ytId = extrairIdYouTube(limpo);
        const driveId = extrairIdGoogleDrive(limpo);

        if (ytId || driveId) {
            if (player) {
                player.pause();
                player.style.display = "none";
            }
            if (embedBox) {
                const srcEmbed = ytId
                    ? `https://www.youtube.com/embed/${ytId}?autoplay=1`
                    : `https://drive.google.com/file/d/${driveId}/preview`;

                embedBox.innerHTML = `<iframe src="${srcEmbed}" style="width:100%;height:100%;border:0;border-radius:8px;" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
                embedBox.style.display = "block";
            }
            return;
        }

        if (embedBox) {
            embedBox.innerHTML = "";
            embedBox.style.display = "none";
        }

        if (player && source) {
            player.style.display = "block";
            source.src = limpo.replace(/\\/g, "/");
            player.load();
            player.play().catch(() => {});
        }
    }

    async function enviarMp4ParaPastaProjeto(arquivo) {
        const resposta = await fetch("/api/upload", {
            method: "POST",
            headers: {
                "Content-Type": "application/octet-stream",
                "X-File-Name": encodeURIComponent(arquivo.name)
            },
            body: arquivo
        });

        if (!resposta.ok) {
            throw new Error("Servidor local não respondeu ao upload.");
        }

        const dados = await resposta.json();
        if (!dados.ok || !dados.caminhoRelativo) {
            throw new Error(dados.erro || "Erro ao salvar o arquivo na pasta do projeto.");
        }

        return dados.caminhoRelativo;
    }

    window.PlayerModulo = {
        trocarVideo,
        enviarMp4ParaPastaProjeto
    };
})();
