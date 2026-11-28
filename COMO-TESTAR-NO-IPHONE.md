# Vertigem Clínica no iPhone

Este repositório é o app iOS nativo de **Vertigem Clínica** (Capacitor 7, Swift Package Manager), com ícone, tela de abertura, nome em português, manifesto de privacidade ("dados não coletados") e compartilhamento nativo do PDF.

- Identificador do app (bundle ID): `br.com.tavaressolucoes.vertigemclinica`
- Versão: 1.0 (o número do build é definido automaticamente pela esteira)
- Código do app web: `web/` (é copiado para `www/` e empacotado no app)

## Caminho 1 — TestFlight, sem precisar do Mac (recomendado)

Feito uma vez:

1. **App Store Connect → Apps → (+) Novo app.** Plataforma iOS, nome "Vertigem Clínica", idioma Português (Brasil), bundle ID `br.com.tavaressolucoes.vertigemclinica` (se ele não aparecer na lista, registre-o antes em developer.apple.com → Certificates, IDs & Profiles → Identifiers), SKU livre.
2. **App Store Connect → Usuários e acesso → Integrações → App Store Connect API → Chaves da equipe → (+).** Crie uma chave com acesso **App Manager**. Anote o *Issuer ID* e o *Key ID* e baixe o arquivo `AuthKey_XXXX.p8` (só pode ser baixado uma vez).
3. **GitHub → este repositório → Settings → Secrets and variables → Actions → New repository secret.** Crie quatro segredos:
   - `APPLE_TEAM_ID`: o Team ID (developer.apple.com → Membership details)
   - `ASC_KEY_ID`: o Key ID
   - `ASC_ISSUER_ID`: o Issuer ID
   - `ASC_KEY_P8`: o conteúdo inteiro do arquivo .p8, incluindo as linhas BEGIN e END

A cada versão:

4. **GitHub → Actions → TestFlight → Run workflow.** Em cerca de 15 minutos o build aparece no App Store Connect → TestFlight (o processamento da Apple pode levar mais alguns minutos).
5. No TestFlight do App Store Connect, adicione você como testador interno. No iPhone, instale o app **TestFlight** da App Store e aceite o convite. O app aparece com o ícone, pronto para usar.

## Caminho 2 — direto pelo Xcode no seu Mac

1. Instale o Node.js 22 e o Xcode 16 ou mais novo.
2. No Terminal, dentro desta pasta: `npm ci` e depois `npm run sync`.
3. Abra `ios/App/App.xcodeproj` no Xcode.
4. Em *Signing & Capabilities*, escolha sua equipe.
5. Conecte o iPhone por cabo, selecione-o como destino e clique em Run (▶).

## Antes de enviar para revisão da App Store

- Capturas de tela, descrição, palavras-chave, política de privacidade e URL de suporte (as páginas podem ficar no repositório `app-privacy-policies`, como nos seus outros apps).
- Notas para o revisor explicando que o app é para profissionais de saúde e como usar os casos de exemplo.
