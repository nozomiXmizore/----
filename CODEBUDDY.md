# CODEBUDDY.md

This file provides guidance to CodeBuddy Code when working with code in this repository.

## Project Overview

A first-person pixel mecha drop game. Player is inside a cockpit seeing control levers/buttons, a central transparent window showing outside scenery (clouds, birds), and two mechanical arms (left shield, right grenade cannon). Gameplay involves activating mecha systems via sequential button/lever clicks before "strategic deployment" begins.

## Technology Direction

- **Noita-style all-pixel generation**: Procedurally generated pixel art without external image assets
- **First-person cockpit view**: Window divided into central square viewport + left/right parallelogram windows with metal bracket separators for depth
- **Git version control**: Required for this project (per user request)

## Game Sequence

1. Opening scene: player inside cockpit,窗外风景在天上
2. Player clicks levers/buttons in sequence to activate mecha systems
3. Chat bubble: "战略投放！"
4. Descent sequence: plane passes through → helicopter attacking rooftop (half destroyed) → street占比增加 → Japanese intersection with torii gate + 靖国神社 silhouette, fires and craters
5. Chat bubble: "，开始歼灭"
6. Game end

## Visual Effects

- Outside view moves upward during descent (falling sensation)
- Vertical white lines for wind effect
- Status lights at top of screen: green → red as each step activates

## Architecture Notes

- Single HTML/JS game structure (no framework specified)
- Procedural pixel generation for scenery elements (clouds, birds, buildings, torii gate, 靖国神社)
- Cockpit UI with interactive levers and buttons
- Sequence-based activation system with timed challenge mode

## Development Commands

Version control:
```bash
git init
git add .
git commit -m "message"
```

No build system yet established — pure HTML/JS project.