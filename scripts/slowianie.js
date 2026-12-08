"use strict";

const SLOWIANIE_ATTRIBUTES = [
  { key: "krzepa", label: "Krzepa" },
  { key: "zrecznosc", label: "Zręczność" },
  { key: "duch", label: "Duch" },
  { key: "umysl", label: "Umysł" },
  { key: "zmysly", label: "Zmysły" },
];

const { NumberField, SchemaField, StringField } = foundry.data.fields;

class SlowianieCharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      profile: new SchemaField({
        ancestry: new StringField({ required: true, blank: true }),
        birthplace: new StringField({ required: true, blank: true }),
        deity: new StringField({ required: true, blank: true }),
        profession: new StringField({ required: true, blank: true }),
      }),
      attributes: new SchemaField({
        krzepa: new NumberField({ required: true, integer: true, initial: 0 }),
        zrecznosc: new NumberField({ required: true, integer: true, initial: 0 }),
        duch: new NumberField({ required: true, integer: true, initial: 0 }),
        umysl: new NumberField({ required: true, integer: true, initial: 0 }),
        zmysly: new NumberField({ required: true, integer: true, initial: 0 }),
      }),
      curse: new StringField({ required: true, blank: true }),
      talents: new StringField({ required: true, blank: true }),
      notes: new StringField({ required: true, blank: true }),
    };
  }
}

class SlowianieSkillData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      attribute: new StringField({
        required: true,
        options: SLOWIANIE_ATTRIBUTES.map(({ key }) => key),
        initial: "krzepa",
      }),
      value: new NumberField({ required: true, integer: true, initial: 0 }),
    };
  }
}

class SlowianieTalentData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new StringField({ required: true, blank: true }),
    };
  }
}

function slowianieEscapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function slowianieNumber(value, label) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${label} musi być liczbą.`);
  }
  return parsed;
}

function slowianieReportError(message, error) {
  console.error(`[slowianie-rpg] ${message}`, error);
  ui.notifications.error(`${message} ${error.message}`);
}

async function addSkill(event, target) {
  event.preventDefault();
  await this.actor.createEmbeddedDocuments("Item", [{
    name: "Nowa umiejętność",
    type: "skill",
    system: {
      attribute: "krzepa",
      value: 0,
    },
  }]);
}

async function deleteSkill(event, target) {
  event.preventDefault();
  const itemId = target.dataset.itemId;
  if (!itemId || !window.confirm("Usunąć tę umiejętność z karty postaci?")) return;
  await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
}

async function addTalent(event, target) {
  event.preventDefault();
  await this.actor.createEmbeddedDocuments("Item", [{
    name: "Nowy talent",
    type: "talent",
    system: {
      description: "",
    },
  }]);
}

async function deleteTalent(event, target) {
  event.preventDefault();
  const itemId = target.dataset.itemId;
  if (!itemId || !window.confirm("Usunąć ten talent z karty postaci?")) return;
  await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
}

async function rollSkill(event, target) {
  event.preventDefault();
  const skill = this.actor.items.get(target.dataset.itemId);
  if (!skill || skill.type !== "skill") {
    throw new Error("Nie znaleziono wybranej umiejętności.");
  }

  const skillRow = target.closest("[data-skill-row]");
  const skillNameInput = skillRow?.querySelector(".skill-name");
  const skillAttributeInput = skillRow?.querySelector(".skill-attribute");
  const skillValueInput = skillRow?.querySelector(".skill-value");
  if (!skillRow || !skillNameInput || !skillAttributeInput || !skillValueInput) {
    throw new Error("Nie udało się odczytać danych wybranej umiejętności z karty.");
  }

  const skillName = skillNameInput.value;
  const attributeKey = skillAttributeInput.value;
  const attribute = SLOWIANIE_ATTRIBUTES.find((entry) => entry.key === attributeKey);
  if (!attribute) {
    throw new Error("Wybierz prawidłowy atrybut dla tej umiejętności.");
  }

  const attributeInput = this.element.querySelector(
    `[name="system.attributes.${attributeKey}"]`,
  );
  if (!attributeInput) {
    throw new Error(`Nie znaleziono pola atrybutu ${attribute.label} na karcie.`);
  }

  const bonusInput = this.element.querySelector("[data-roll-bonus]");
  const penaltyInput = this.element.querySelector("[data-roll-penalty]");
  const bonus = slowianieNumber(bonusInput?.value || 0, "Premia gracza");
  const penalty = slowianieNumber(penaltyInput?.value || 6, "Kara MG");
  const attributeValue = slowianieNumber(attributeInput.value, attribute.label);
  const skillValue = slowianieNumber(skillValueInput.value, skillName || "Umiejętność");

  await this.actor.update({
    [`system.attributes.${attributeKey}`]: attributeValue,
  });
  await skill.update({
    name: skillName,
    "system.attribute": attributeKey,
    "system.value": skillValue,
  });

  const playerRoll = await new Roll(
    "2d6 + @attribute + @skill + @bonus",
    { attribute: attributeValue, skill: skillValue, bonus },
  ).evaluate();
  const gmRoll = await new Roll("2d6 + @penalty", { penalty }).evaluate();
  const playerContent = await playerRoll.render();
  const gmContent = await gmRoll.render();
  const success = playerRoll.total >= gmRoll.total;
  const resultLabel = success ? "Sukces" : "Porażka";
  const escapedSkillName = slowianieEscapeHtml(skillName);
  const attributeLabel = slowianieEscapeHtml(attribute.label);
  const content = `
    <section class="slowianie-roll-card">
      <h3>Test zwyczajny: ${escapedSkillName}</h3>
      <p>Atrybut: ${attributeLabel} (${attributeValue}) · Umiejętność: ${skillValue} · Premia: ${bonus}</p>
      <div class="slowianie-roll-columns">
        <div><h4>Gracz · ${playerRoll.total}</h4>${playerContent}</div>
        <div><h4>MG · ${gmRoll.total}</h4>${gmContent}</div>
      </div>
      <strong class="slowianie-roll-result ${success ? "is-success" : "is-failure"}">${resultLabel}</strong>
      <p class="slowianie-roll-note">Remis rozstrzygany jest na korzyść gracza.</p>
    </section>`;

  await ChatMessage.implementation.create({
    speaker: ChatMessage.getSpeaker({ actor: this.actor }),
    content,
  });
}

const SlowianieCharacterSheetBase = foundry.applications.api.HandlebarsApplicationMixin(
  foundry.applications.sheets.ActorSheetV2,
);

class SlowianieCharacterSheet extends SlowianieCharacterSheetBase {
  static DEFAULT_OPTIONS = {
    classes: ["slowianie-rpg", "sheet", "actor"],
    position: { width: 880, height: 820 }, window: { resizable: true },
    form: {
      closeOnSubmit: false,
      submitOnChange: true,
    },
    actions: {
      addSkill: async function (event, target) {
        try {
          await addSkill.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się dodać umiejętności.", error);
        }
      },
      deleteSkill: async function (event, target) {
        try {
          await deleteSkill.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się usunąć umiejętności.", error);
        }
      },
      addTalent: async function (event, target) {
        try {
          await addTalent.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się dodać talentu.", error);
        }
      },
      deleteTalent: async function (event, target) {
        try {
          await deleteTalent.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się usunąć talentu.", error);
        }
      },
      rollSkill: async function (event, target) {
        try {
          await rollSkill.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się wykonać testu.", error);
        }
      },
    },
  };

  static PARTS = {
    form: {
      template: "systems/slowianie-rpg/templates/actor/character-sheet.hbs",
    },
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.actor = this.actor;
    context.system = this.actor.system;
    context.attributes = SLOWIANIE_ATTRIBUTES.map(({ key, label }) => ({
      key,
      label,
      value: this.actor.system.attributes?.[key] ?? 0,
    }));
    context.attributeOptions = Object.fromEntries(
      SLOWIANIE_ATTRIBUTES.map(({ key, label }) => [key, label]),
    );
    context.skills = this.actor.items
      .filter((item) => item.type === "skill")
      .map((item) => ({
        id: item.id,
        name: item.name,
        value: item.system.value ?? 0,
        attribute: item.system.attribute ?? "krzepa",
      }));
    context.talents = this.actor.items
      .filter((item) => item.type === "talent")
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.system.description ?? "",
      }));
    context.legacyTalents = this.actor.system.talents;
    context.isGM = game.user.isGM;
    context.editable = this.isEditable;
    return context;
  }
}

Hooks.once("init", () => {
  CONFIG.Actor.dataModels = CONFIG.Actor.dataModels || {};
  CONFIG.Item.dataModels = CONFIG.Item.dataModels || {};
  CONFIG.Actor.dataModels.character = SlowianieCharacterData;
  CONFIG.Item.dataModels.skill = SlowianieSkillData;
  CONFIG.Item.dataModels.talent = SlowianieTalentData;

  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.Actor,
    game.system.id,
    SlowianieCharacterSheet,
    {
      types: ["character"],
      makeDefault: true,
      label: "Karta postaci — Słowianie RPG",
    },
  );
  console.log("Słowianie RPG | System gotowy");
});
