"use strict";

const SLOWIANIE_ATTRIBUTES = [
  { key: "krzepa", label: "Krzepa" },
  { key: "zrecznosc", label: "Zręczność" },
  { key: "duch", label: "Duch" },
  { key: "umysl", label: "Umysł" },
  { key: "zmysly", label: "Zmysły" },
];

const SLOWIANIE_DAMAGE_MODES = {
  melee: "W zwarciu",
  ranged: "Dystansowa",
  thrown: "Rzucana",
};
const SLOWIANIE_DAMAGE_DICE = ["1d4", "1d6", "1d8", "1d10", "1d12", "2d6"];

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

class SlowianieEquipmentData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new StringField({ required: true, blank: true }),
      quantity: new NumberField({ required: true, integer: true, min: 0, initial: 1 }),
      weight: new NumberField({ required: true, min: 0, initial: 0 }),
      price: new StringField({ required: true, blank: true }),
      attackSkill: new StringField({ required: true, blank: true }),
      attackAttribute: new StringField({
        required: true,
        options: SLOWIANIE_ATTRIBUTES.map(({ key }) => key),
        initial: "zrecznosc",
      }),
      attackBonus: new NumberField({ required: true, integer: true, initial: 0 }),
      damageMode: new StringField({
        required: true,
        options: Object.keys(SLOWIANIE_DAMAGE_MODES),
        initial: "melee",
      }),
      damageDie: new StringField({
        required: true,
        options: SLOWIANIE_DAMAGE_DICE,
        initial: "1d6",
      }),
      projectileDie: new StringField({
        required: true,
        options: SLOWIANIE_DAMAGE_DICE,
        initial: "1d6",
      }),
      damageBonus: new NumberField({ required: true, integer: true, initial: 0 }),
      range: new NumberField({ required: true, min: 0, initial: 0 }),
    };
  }
}

const SLOWIANIE_COMPENDIA = [
  { name: "slowianie-rpg-talents", label: "Słowianie RPG — Talenty" },
  { name: "slowianie-rpg-equipment", label: "Słowianie RPG — Wyposażenie" },
];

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

async function ensureCompendia() {
  const createdPacks = [];
  for (const definition of SLOWIANIE_COMPENDIA) {
    let pack = game.packs.get(`world.${definition.name}`);
    if (!pack) {
      pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
        name: definition.name,
        label: definition.label,
        type: "Item",
        package: "world",
        system: game.system.id,
        ownership: { PLAYER: "OBSERVER" },
      });
      await pack.configure({
        locked: false,
        ownership: { PLAYER: "OBSERVER" },
      });
      createdPacks.push(definition.label);
    }

    if (pack.documentName !== "Item") {
      throw new Error(`Kompendium ${definition.label} musi zawierać przedmioty.`);
    }
  }

  if (createdPacks.length) {
    ui.notifications.info(`Utworzono kompendia: ${createdPacks.join(", ")}.`);
  }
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

async function addEquipment(event, target) {
  event.preventDefault();
  await this.actor.createEmbeddedDocuments("Item", [{
    name: "Nowe wyposażenie",
    type: "equipment",
    system: {
      description: "",
      quantity: 1,
      weight: 0,
      price: "",
    },
  }]);
}

async function deleteEquipment(event, target) {
  event.preventDefault();
  const itemId = target.dataset.itemId;
  if (!itemId || !window.confirm("Usunąć ten przedmiot z wyposażenia postaci?")) return;
  await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
}

async function slowianieRollWeaponDamage(actor, weapon) {
  const damageMode = weapon.system.damageMode;
  const damageDie = weapon.system.damageDie;
  const projectileDie = weapon.system.projectileDie;
  const damageBonus = slowianieNumber(weapon.system.damageBonus ?? 0, "Premia do obrażeń");
  const damageParts = [damageDie];
  const damageData = { bonus: damageBonus };

  if (damageMode === "ranged") {
    damageParts.push(projectileDie);
  } else {
    damageData.strength = slowianieNumber(
      actor.system.attributes?.krzepa ?? 0,
      "Krzepa",
    );
    damageParts.push("@strength");
  }
  if (damageBonus) damageParts.push("@bonus");

  const damageRoll = await new Roll(damageParts.join(" + "), damageData).evaluate();
  const damageContent = await damageRoll.render();
  const damageLabel = damageMode === "ranged"
    ? `${damageDie} + ${projectileDie}${damageBonus ? " + premia" : ""}`
    : `${damageDie} + Krzepa${damageBonus ? " + premia" : ""}`;

  return {
    roll: damageRoll,
    content: `
      <h4>Obrażenia (${slowianieEscapeHtml(damageLabel)}): ${damageRoll.total}</h4>
      ${damageContent}`,
  };
}

async function saveItem(event) {
  event.preventDefault();
  const nameInput = this.element.querySelector('[name="name"]');
  if (!nameInput) throw new Error("Nie znaleziono pola nazwy przedmiotu.");
  if (!nameInput.value.trim()) {
    nameInput.reportValidity();
    throw new Error("Nazwa przedmiotu nie może być pusta.");
  }

  const updates = { name: nameInput.value };
  const fields = [
    ["system.description", "Opis"],
    ["system.quantity", "Ilość"],
    ["system.weight", "Ciężar"],
    ["system.price", "Cena / wartość"],
    ["system.attackSkill", "Umiejętność ataku"],
    ["system.attackAttribute", "Atrybut ataku"],
    ["system.attackBonus", "Premia do ataku"],
    ["system.damageMode", "Rodzaj broni"],
    ["system.damageDie", "Kość obrażeń broni"],
    ["system.projectileDie", "Kość pocisku"],
    ["system.damageBonus", "Premia do obrażeń"],
    ["system.range", "Zasięg"],
  ];
  for (const [field, label] of fields) {
    const input = this.element.querySelector(`[name="${field}"]`);
    if (!input) continue;
    updates[field] = input.type === "number" ? slowianieNumber(input.value, label) : input.value;
  }

  await this.item.update(updates);
  ui.notifications.info(`Zapisano przedmiot „${nameInput.value}”.`);
}

async function rollWeaponAttack(event, target) {
  event.preventDefault();
  const weapon = this.actor.items.get(target.dataset.itemId);
  if (!weapon || weapon.type !== "equipment") {
    throw new Error("Nie znaleziono wybranej broni.");
  }

  const skillName = weapon.system.attackSkill?.trim();
  if (!skillName) {
    throw new Error("Uzupełnij umiejętność ataku w statystykach broni.");
  }
  const skill = this.actor.items.find((item) =>
    item.type === "skill" && item.name.trim().toLocaleLowerCase() === skillName.toLocaleLowerCase(),
  );
  if (!skill) {
    throw new Error(`Postać nie ma umiejętności „${skillName}”.`);
  }

  const targets = Array.from(game.user.targets ?? []);
  if (targets.length > 1) {
    throw new Error("Wybierz najwyżej jeden cel, aby automatycznie rozstrzygnąć obronę.");
  }
  const targetActor = targets[0]?.actor ?? null;
  if (targets.length && !targetActor) {
    throw new Error("Wybrany cel nie ma przypisanego aktora.");
  }

  const damageMode = weapon.system.damageMode;
  const damageDie = weapon.system.damageDie;
  const projectileDie = weapon.system.projectileDie;
  if (!Object.hasOwn(SLOWIANIE_DAMAGE_MODES, damageMode)) {
    throw new Error("Wybierz prawidłowy rodzaj obrażeń broni.");
  }
  if (!SLOWIANIE_DAMAGE_DICE.includes(damageDie)) {
    throw new Error("Wybierz prawidłową kość obrażeń broni.");
  }
  if (damageMode === "ranged" && !SLOWIANIE_DAMAGE_DICE.includes(projectileDie)) {
    throw new Error("Wybierz prawidłową kość obrażeń pocisku.");
  }

  const attackAttributeKey = weapon.system.attackAttribute ?? "zrecznosc";
  const attackAttribute = SLOWIANIE_ATTRIBUTES.find((entry) => entry.key === attackAttributeKey);
  if (!attackAttribute) {
    throw new Error("Wybierz prawidłowy atrybut ataku broni.");
  }
  const attackAttributeValue = slowianieNumber(
    this.actor.system.attributes?.[attackAttributeKey] ?? 0,
    attackAttribute.label,
  );
  const skillValue = slowianieNumber(skill.system.value ?? 0, skillName);
  const attackBonus = slowianieNumber(weapon.system.attackBonus ?? 0, "Premia do ataku");
  const damageBonus = slowianieNumber(weapon.system.damageBonus ?? 0, "Premia do obrażeń");
  const attackRoll = await new Roll(
    "2d6 + @attribute + @skill + @bonus",
    { attribute: attackAttributeValue, skill: skillValue, bonus: attackBonus },
  ).evaluate();

  let defenseRoll;
  let defenseMode;
  let defenseSkill;
  if (targetActor) {
    const defenderSkills = targetActor.items.filter((item) => item.type === "skill");
    const matchingSkill = defenderSkills.find((item) =>
      item.name.trim().toLocaleLowerCase() === skillName.toLocaleLowerCase(),
    );
    const skillOptions = defenderSkills.map((item) =>
      `<option value="${slowianieEscapeHtml(item.id)}"${item.id === matchingSkill?.id ? " selected" : ""}>${slowianieEscapeHtml(item.name)}</option>`,
    ).join("");
    const choice = await foundry.applications.api.DialogV2.input({
      window: { title: `Obrona: ${targetActor.name}` },
      content: `
        <div class="form-group">
          <label for="slowianie-defense-mode">Sposób obrony</label>
          <select id="slowianie-defense-mode" name="defenseMode">
            <option value="dodge">Unik — 2k6 + Zręczność</option>
            <option value="parry">Parowanie — 2k6 + Zręczność + umiejętność</option>
          </select>
        </div>
        <div class="form-group">
          <label for="slowianie-defense-skill">Umiejętność do parowania</label>
          <select id="slowianie-defense-skill" name="defenseSkillId">
            ${skillOptions || '<option value="">Brak umiejętności</option>'}
          </select>
        </div>
        <div class="form-group">
          <label for="slowianie-defense-bonus">Premia z innych źródeł</label>
          <input id="slowianie-defense-bonus" name="defenseBonus" type="number" step="1" value="0">
        </div>`,
      ok: { label: "Rzuć obronę" },
      rejectClose: false,
    });

    if (choice) {
      defenseMode = choice.defenseMode;
      if (!["dodge", "parry"].includes(defenseMode)) {
        throw new Error("Wybierz prawidłowy sposób obrony.");
      }
      defenseSkill = targetActor.items.get(choice.defenseSkillId);
      if (defenseMode === "parry" && (!defenseSkill || defenseSkill.type !== "skill")) {
        throw new Error("Wybierz umiejętność używaną do parowania.");
      }

      const defenseDexterity = slowianieNumber(
        targetActor.system.attributes?.zrecznosc ?? 0,
        "Zręczność obrońcy",
      );
      const defenseBonus = slowianieNumber(choice.defenseBonus || 0, "Premia obrony");
      const defenseFormula = defenseMode === "parry"
        ? "2d6 + @dexterity + @skill + @bonus"
        : "2d6 + @dexterity + @bonus";
      const defenseSkillValue = defenseMode === "parry"
        ? slowianieNumber(defenseSkill.system.value ?? 0, defenseSkill.name)
        : 0;
      defenseRoll = await new Roll(defenseFormula, {
        dexterity: defenseDexterity,
        skill: defenseSkillValue,
        bonus: defenseBonus,
      }).evaluate();
    }
  }

  const weaponName = slowianieEscapeHtml(weapon.name);
  const skillLabel = slowianieEscapeHtml(skillName);
  const attackContent = await attackRoll.render();
  let content = `
    <section class="slowianie-roll-card">
      <h3>Atak: ${weaponName}</h3>
      <p>Umiejętność: ${skillLabel} · ${slowianieEscapeHtml(attackAttribute.label)}: ${attackAttributeValue} · Premia: ${attackBonus} · Wynik: ${attackRoll.total}</p>
      ${attackContent}`;

  if (defenseRoll) {
    const defenseContent = await defenseRoll.render();
    const hit = attackRoll.total >= defenseRoll.total;
    const targetName = slowianieEscapeHtml(targetActor.name);
    const defenseLabel = defenseMode === "parry"
      ? `Parowanie (${slowianieEscapeHtml(defenseSkill.name)})`
      : "Unik";
    content += `
      <h4>Obrona: ${targetName} — ${defenseLabel} (${defenseRoll.total})</h4>
      ${defenseContent}
      <strong class="slowianie-roll-result ${hit ? "is-success" : "is-failure"}">${hit ? "Trafienie" : "Atak odparty"}</strong>`;

    if (hit) {
      const damage = await slowianieRollWeaponDamage(this.actor, weapon);
      content += `${damage.content}
        <p>Uwzględnij stopień ochrony pancerza celu.</p>`;
    }
  } else {
    content += `<p>Brak rozstrzygnięcia obrony — porównaj wynik z obroną celu ręcznie. Remis sprzyja atakującemu.</p>`;
    const damage = await slowianieRollWeaponDamage(this.actor, weapon);
    content += damage.content;
  }
  content += "</section>";

  await ChatMessage.implementation.create({
    speaker: ChatMessage.getSpeaker({ actor: this.actor }),
    content,
  });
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

const SlowianieItemSheetBase = foundry.applications.api.HandlebarsApplicationMixin(
  foundry.applications.sheets.ItemSheetV2,
);

class SlowianieItemSheet extends SlowianieItemSheetBase {
  static DEFAULT_OPTIONS = {
    classes: ["slowianie-rpg", "sheet", "item"],
    position: { width: 520, height: 560 },
    form: {
      closeOnSubmit: false,
    },
    actions: {
      saveItem: async function (event) {
        try {
          await saveItem.call(this, event);
        } catch (error) {
          slowianieReportError("Nie udało się zapisać przedmiotu.", error);
        }
      },
    },
  };

  static PARTS = {
    form: {
      template: "systems/slowianie-rpg/templates/item/item-sheet.hbs",
    },
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.item = this.item;
    context.system = this.item.system;
    context.isTalent = this.item.type === "talent";
    context.isEquipment = this.item.type === "equipment";
    context.editable = this.isEditable;
    context.attributes = Object.fromEntries(
      SLOWIANIE_ATTRIBUTES.map(({ key, label }) => [key, label]),
    );
    context.damageModes = SLOWIANIE_DAMAGE_MODES;
    context.damageDice = Object.fromEntries(SLOWIANIE_DAMAGE_DICE.map((die) => [die, die]));
    return context;
  }
}

class SlowianieCharacterSheet extends SlowianieCharacterSheetBase {
  static DEFAULT_OPTIONS = {
    classes: ["slowianie-rpg", "sheet", "actor"],
    position: { width: 880, height: 820 },
    window: { resizable: true },
    form: {
      closeOnSubmit: false,
      submitOnChange: false,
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
      addEquipment: async function (event, target) {
        try {
          await addEquipment.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się dodać wyposażenia.", error);
        }
      },
      deleteEquipment: async function (event, target) {
        try {
          await deleteEquipment.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się usunąć wyposażenia.", error);
        }
      },
      rollWeaponAttack: async function (event, target) {
        try {
          await rollWeaponAttack.call(this, event, target);
        } catch (error) {
          slowianieReportError("Nie udało się rozstrzygnąć ataku bronią.", error);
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

  _processFormData(event, form, formData) {
    const submitData = super._processFormData(event, form, formData);
    if (submitData && typeof submitData === "object") {
      delete submitData.items;
    }
    return submitData;
  }

  async _onChangeForm(formConfig, event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) {
      return;
    }

    if (target.name === "name") {
      if (target.value.trim()) await this.actor.update({ name: target.value });
      return;
    }

    if (!target.name?.startsWith("items.") && target.name?.startsWith("system.")) {
      let value = target.value;
      if (target.dataset.dtype === "Number" || target.type === "number") {
        value = slowianieNumber(target.value, target.getAttribute("aria-label") || "Wartość");
      }
      await this.actor.update({ [target.name]: value });
      return;
    }

    const match = /^items\.([^.]+)\.(.+)$/.exec(target.name);
    if (!match) {
      await super._onChangeForm(formConfig, event);
      return;
    }
    const [, itemId, field] = match;
    const item = this.actor.items.get(itemId);
    if (!item) return;

    let value = target.value;
    if (target.dataset.dtype === "Number" || target.type === "number") {
      value = slowianieNumber(target.value, target.getAttribute("aria-label") || "Wartość");
    }
    await item.update({ [field]: value });
  }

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
    const attackSkillOptions = Object.fromEntries(
      context.skills
        .map((skill) => [skill.name, skill.name])
        .filter(([name]) => name.trim()),
    );
    context.talents = this.actor.items
      .filter((item) => item.type === "talent")
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.system.description ?? "",
      }));
    context.equipment = this.actor.items
      .filter((item) => item.type === "equipment")
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.system.description ?? "",
        quantity: item.system.quantity ?? 1,
        weight: item.system.weight ?? 0,
        price: item.system.price ?? "",
        attackSkill: item.system.attackSkill ?? "",
        attackAttribute: item.system.attackAttribute ?? "zrecznosc",
        attackBonus: item.system.attackBonus ?? 0,
        damageMode: item.system.damageMode ?? "melee",
        damageDie: item.system.damageDie ?? "1d6",
        projectileDie: item.system.projectileDie ?? "1d6",
        damageBonus: item.system.damageBonus ?? 0,
        range: item.system.range ?? 0,
        attackSkillOptions: item.system.attackSkill?.trim()
          ? { ...attackSkillOptions, [item.system.attackSkill]: item.system.attackSkill }
          : attackSkillOptions,
      }));
    context.damageModes = SLOWIANIE_DAMAGE_MODES;
    context.damageDice = Object.fromEntries(SLOWIANIE_DAMAGE_DICE.map((die) => [die, die]));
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
  CONFIG.Item.dataModels.equipment = SlowianieEquipmentData;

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
  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.Item,
    game.system.id,
    SlowianieItemSheet,
    {
      types: ["talent", "equipment"],
      makeDefault: true,
      label: "Karta przedmiotu — Słowianie RPG",
    },
  );
  console.log("Słowianie RPG | System gotowy");
});

Hooks.once("ready", async () => {
  if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
  try {
    await ensureCompendia();
  } catch (error) {
    slowianieReportError("Nie udało się przygotować kompendiów Słowianie RPG.", error);
  }
});
