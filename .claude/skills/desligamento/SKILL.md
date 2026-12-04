---
name: "desligamento"
description: "Roteiro de desligamento de colaborador do escritório (Advbox, Suri, Discord, Microsoft 365 Admin). Use quando o usuário pedir para \"desligar\", \"desativar\" ou fazer o offboarding de uma pessoa."
---

# Desligamento de colaborador

## Antes de começar — perguntar ao usuário
1. Nome completo e e-mail corporativo da pessoa desligada.
2. Responsável do setor que vai receber as conversas do Suri.
3. Confirmar que o usuário (admin) está logado no Chrome nos sistemas necessários.

## Regras
- Usar o Chrome do usuário (Claude in Chrome). Nunca digitar senhas: o usuário faz todos os logins (admin e conta da pessoa desligada).
- Antes de cada ação irreversível (desativar, sair do servidor, remover licença, trocar e-mail), mostrar o que será feito e esperar "ok".
- No início, abrir o Outlook (outlook.office.com) da pessoa desligada numa aba própria e mantê-lo aberto durante todo o processo, até o fim do passo da Microsoft. Nunca fechar essa aba; usá-la para ler códigos e links de confirmação.
  - O Chrome costuma abrir o Outlook já logado na conta suporte@fernandomiranda.com.br, que NÃO tem acesso à caixa de outros usuários (abrir outlook.office.com/mail/<email>/ dá "accessDenied"). Pedir ao usuário para clicar na foto de perfil → "Entrar com outra conta" e logar com a conta da pessoa desligada. Não clicar em "Sair" da conta suporte (pode derrubar a sessão de admin).
- Pode haver mais de uma pessoa por vez: fazer uma pessoa de cada vez, na ordem pedida, mas dá para adiantar o Advbox de todas (não depende do Outlook).
- Conferir o e-mail corporativo com o usuário antes de usar (ex.: "incial02" vs "inicial02").
- Ordem fixa: Advbox → Suri → Discord → Microsoft Admin (por último, porque o Office é usado até o fim).
- Anotar cada e-mail temporário/novo usado, para o relatório final.

## 1. Advbox (login de admin do usuário)
URL: https://app.advbox.com.br → menu lateral Configurações → Usuários (aba Colaboradores). O nome no Advbox pode ser mais longo que o informado (ex.: "Kallina Silva" = KALLINA SILVA DE OLIVEIRA BRAGA).

Antes de mexer, verificar se já foi feito:
- O filtro "Ativos/Inativos" fica acima da lista. Se a pessoa já estiver em INATIVOS, o Advbox está concluído.
- Clicar no nome abre o painel "Dados do usuário"; o campo E-mail mostra se o e-mail já foi trocado (ex.: um endereço @uorak.com). Fechar o painel no X sem clicar em "Atualizar dados do usuário".

Como desabilitar: na linha do usuário na lista, à direita, ficam 3 ícones (Editar, Mover tarefas, Mover para lixeira). Eles ficam fora da tela e é preciso rolar a tabela para a direita. O ícone de lixeira ("Mover para lixeira") é o que desabilita: pede "Tem certeza que deseja excluir?" → Excluir, e a pessoa passa para a lista de INATIVOS (não some do sistema). A bolinha verde "Ativo" no avatar só abre o perfil. O botão Excluir tem contagem regressiva e cancela sozinho se ninguém clicar. Depois, conferir no filtro Inativos.

Passos:
1. Abrir o Advbox e localizar o usuário da pessoa desligada.
2. Gerar e-mail temporário em https://www.invertexto.com/gerador-email-temporario e anotar o endereço.
3. Alterar o e-mail do usuário no Advbox para o e-mail temporário.
4. Abrir a caixa do e-mail temporário no invertexto e clicar no link de confirmação.
5. Desabilitar o usuário no Advbox (ícone de lixeira na linha → Excluir; conferir em Inativos).

## 2. Suri chatbox
1. Login na conta da pessoa desligada (o usuário faz o login).
2. Alterar o e-mail da conta para um e-mail temporário (mesmo processo do Advbox) e confirmar.
3. No painel de admin do usuário: transferir as conversas da pessoa para o responsável do setor.
4. No painel de admin: desativar o usuário.

## 3. Discord
1. Login na conta da pessoa desligada (o usuário faz o login).
2. Sair do servidor do escritório.
3. Criar e-mail no Proton Mail (pedir "ok" para criar a conta a cada desligamento):
   - Claude abre a página de cadastro gratuito, gera um nome de usuário aleatório e preenche.
   - O usuário digita a senha e resolve a verificação humana/CAPTCHA (Claude não faz essas partes).
   - Claude anota o endereço criado para o relatório.
4. No Discord: Configurações → Minha conta → Editar e-mail.
5. O código de verificação chega no Outlook corporativo da pessoa: Claude abre o Outlook, lê o código e mostra; o usuário digita o código no Discord.
6. Claude preenche o novo e-mail (o do Proton). Se o Discord pedir a senha da conta, o usuário digita.
7. Claude abre a caixa do Proton e clica no link de confirmação do Discord.

## 4. Microsoft 365 Admin (admin.microsoft.com)
1. Localizar o usuário da pessoa desligada.
2. Alterar o nome de exibição para "LIVRE".
3. Remover a licença do pacote Office.
4. Redefinir a senha: Claude abre a tela "Redefinir senha" do usuário, desmarca "gerar senha automaticamente" e PARA. O usuário digita a senha padrão do escritório (Claude nunca digita senhas nem a guarda neste arquivo). Depois Claude confirma que a redefinição foi concluída.

## Relatório final
Gerar um resumo com: pessoa, data, e-mails temporários/Proton usados, para quem foram as conversas do Suri, e o status de cada sistema (feito / pendente).