# Bicho Chique — estado em 8 dez 2026

Site do petshop em `figma/`. O laboratório publicado é a VM em `http://192.168.157.132/`. O repositório não guarda senha, CPF nem o `.env` da VM.

## O que a tela faz

- Um menu só, em todas as páginas: Início, Valores, Agenda, Meus pets e Loja. A conta da administração também vê Minha conta, Conversas, Agenda da loja, o cadastro da Loja e Administração.
- A página inicial mostra a agenda do dia, manhã e tarde, com o expediente daquele dia.
- Valores seguem o catálogo 2026. Banho, pacotes e planos ocupam a largura e separam pelagem curta, média e longa. Os demais serviços ficam em três colunas, com o preço ao lado do porte. No celular, uma coluna.
- A agenda do cliente mostra os horários ocupados da loja. O horário da própria conta aparece num verde-água da paleta. Visitante e administração não recebem esse destaque.
- A loja tem duas esteiras. Cada uma avança um card por vez e para quando o mouse está em cima ou quando a pessoa arrasta.
- O pet aceita foto JPEG, PNG ou WebP de até 3 MB.
- O painel da administração é uma tela de três colunas. Os blocos têm largura fixa. Ao mover um, os outros abrem espaço na coluna e não se sobrepõem. Aumentar a altura empurra os de baixo.
- A agenda da loja tem dia, semana e mês. O dia é uma grade de horas. Arrastar um horário muda a hora e conserva os minutos. Os ainda não confirmados ficam acima dos confirmados. Dá para confirmar vários de uma vez, a partir de dois. Cancelar e remarcar continuam na mesma lista.

## Conta, agenda e catálogo

- Login por e-mail e senha. Sessão no cookie `bicho_session`.
- Porte: micro, pequeno, médio, grande e XG. Pelagem: curta, média e longa.
- O horário é o da loja, `America/Sao_Paulo`. O serviço precisa caber no mesmo turno. Capacidade e folga saem da configuração da loja.
- O expediente é editável: cada padrão tem dois turnos e os dias da semana. Turnos que se cruzam são recusados.
- Status: `marcado` ocupa e espera a loja, `confirmado` é o reconhecimento da administração, `cancelado` libera o intervalo.

## Banco

Migrações em `figma/drizzle/`, depois da `0000`:

| Arquivo | O que entra |
| --- | --- |
| `0001_conversas.sql` | Conversas da conta e mensagens |
| `0002_catalogo.sql` | Portes micro e XG, pelagem, chave do catálogo e preço do agendamento |
| `0003_loja.sql` | Produtos da vitrine e imagens |
| `0004_pet_foto.sql` | Foto do pet, até 3 MB |

## Publicação na VM de teste

O build é feito fora da VM, com a imagem `node:24-bookworm` e o `site.env` lido por SSH, sem imprimir o arquivo. O pacote `standalone` substitui `/home/bicho/bicho-chique/site`. A cópia anterior fica numa pasta `site.bak-*` e não é apagada. O Nginx da VM aceita envio de até 4 MB para a foto passar. Segredos continuam só na VM.
