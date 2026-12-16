# Histórico de versões — WMK FenShot Studio

As versões do monitor são marcadas com tags Git. Cada correção validada deve gerar um commit e uma nova tag antes de qualquer alteração seguinte.

## Pontos de restauração

| Tag | Commit | Finalidade |
|---|---|---|
| `v0.2.0-screen15-baseline` | `a915559` | Base visual anterior às alterações de layout; referência da tela 15. |
| `v0.3.0-pre-repair` | `51fd4a7` | Estado anterior à correção desta regressão. Guardado apenas para comparação. |
| `backup/pre-repair-20261216-0345` | `51fd4a7` | Backup de segurança criado antes de editar. |

## Regras para próximas versões

1. Criar um ponto de restauração antes de editar.
2. Fazer uma alteração por vez (layout, reconhecimento ou análise).
3. Executar build e testes da extensão.
4. Validar a captura com screenshots reais em largura de painel de 360 px.
5. Só então criar commit e tag de versão.
6. Não sobrescrever uma posição confirmada com uma leitura de baixa confiança.

## Recuperação

Para abrir a versão visual de referência sem alterar a branch atual:

```bat
git switch --detach v0.2.0-screen15-baseline
```

Para voltar a desenvolver nessa versão:

```bat
git switch -c recovery/screen15 v0.2.0-screen15-baseline
```

A recuperação deve ser feita depois de guardar ou commitar qualquer trabalho em andamento.
