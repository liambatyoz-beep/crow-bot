// Crow Bot - Discord.js v14
import { Client, GatewayIntentBits, Partials, REST, Routes, PermissionsBitField } from 'discord.js';
import dotenv from 'dotenv';
dotenv.config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel]
});

const blacklist = new Set();

const commands = [
  { name: "ban", description: "Ban un membre", options: [{ name: "user", type: 6, required: true }] },
  { name: "mute", description: "Mute un membre", options: [{ name: "user", type: 6, required: true }] },
  { name: "ticket", description: "Créer un ticket" },
  {
    name: "blacklist",
    description: "Ajouter ou retirer quelqu'un de la blacklist",
    options: [
      { name: "user", type: 6, required: true },
      { name: "action", type: 3, required: true, choices: [
        { name: "add", value: "add" },
        { name: "remove", value: "remove" }
      ]}
    ]
  }
];

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
  try {
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
    console.log("Commands registered.");
  } catch (err) {
    console.error(err);
  }
})();

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName } = interaction;

  if (commandName === "ban") {
    const member = interaction.options.getMember('user');
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.BanMembers))
      return interaction.reply({ content: "Tu n'as pas la permission.", ephemeral: true });

    await member.ban().catch(() => null);
    return interaction.reply(`🚫 ${member.user.tag} a été banni.`);
  }

  if (commandName === "mute") {
    const member = interaction.options.getMember('user');
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
      return interaction.reply({ content: "Pas la permission.", ephemeral: true });

    await member.timeout(10 * 60 * 1000);
    return interaction.reply(`🔇 ${member.user.tag} a été mute.`);
  }

  if (commandName === "ticket") {
    const channel = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.username}`,
      type: 0,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel] }
      ]
    });

    return interaction.reply({ content: `🎫 Ticket créé : ${channel}`, ephemeral: true });
  }

  if (commandName === "blacklist") {
    const user = interaction.options.getUser('user');
    const action = interaction.options.getString('action');

    if (action === "add") {
      blacklist.add(user.id);
      return interaction.reply(`🟥 ${user.tag} ajouté à la blacklist.`);
    } else {
      blacklist.delete(user.id);
      return interaction.reply(`🟩 ${user.tag} retiré de la blacklist.`);
    }
  }
});

client.on('messageCreate', msg => {
  if (blacklist.has(msg.author.id)) {
    msg.delete().catch(() => null);
  }
});

client.login(process.env.TOKEN);
