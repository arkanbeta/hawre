import { sqliteTable, text, integer, primaryKey, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

export const games = sqliteTable('games', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  creatorName: text('creator_name').notNull(),
  questionCount: integer('question_count').notNull(),
  contentVersion: text('content_version').notNull(),
  createKey: text('create_key').notNull(),
  payloadHash: text('payload_hash').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
}, t => [uniqueIndex('games_create_once').on(t.ownerId,t.createKey), index('games_owner').on(t.ownerId,t.createdAt), index('games_expiry').on(t.expiresAt)]);

export const gameQuestions = sqliteTable('game_questions', {
  gameId: text('game_id').notNull().references(()=>games.id,{onDelete:'cascade'}),
  position: integer('position').notNull(),
  questionId: text('question_id').notNull(),
  prompt: text('prompt').notNull(),
  friendPrompt: text('friend_prompt').notNull(),
  optionsJson: text('options_json').notNull(),
  correctOption: text('correct_option').notNull(),
},t=>[primaryKey({columns:[t.gameId,t.position]}),uniqueIndex('game_question_once').on(t.gameId,t.questionId)]);

export const attempts = sqliteTable('attempts', {
  id:text('id').primaryKey(),
  gameId:text('game_id').notNull().references(()=>games.id,{onDelete:'cascade'}),
  sessionHash:text('session_hash').notNull(),
  playerName:text('player_name').notNull(),
  createdAt:integer('created_at').notNull(),
  finishedAt:integer('finished_at'),
},t=>[uniqueIndex('one_attempt_per_session').on(t.gameId,t.sessionHash),index('attempts_game').on(t.gameId,t.createdAt)]);

export const attemptAnswers = sqliteTable('attempt_answers', {
  attemptId:text('attempt_id').notNull().references(()=>attempts.id,{onDelete:'cascade'}),
  position:integer('position').notNull(),
  optionId:text('option_id').notNull(),
  matches:integer('matches').notNull(),
  submittedAt:integer('submitted_at').notNull(),
},t=>[primaryKey({columns:[t.attemptId,t.position]})]);

export const rateLimits=sqliteTable('rate_limits',{
  key:text('key').primaryKey(),hits:integer('hits').notNull(),expiresAt:integer('expires_at').notNull(),
},t=>[index('rate_expiry').on(t.expiresAt)]);

// Capabilities are stored only as hashes; the raw private link is returned once.
export const gameAccessKeys=sqliteTable('game_access_keys',{
  keyHash:text('key_hash').primaryKey(),
  gameId:text('game_id').notNull().references(()=>games.id,{onDelete:'cascade'}),
  createdAt:integer('created_at').notNull(),
},t=>[index('access_keys_game').on(t.gameId)]);

export const gameManagers=sqliteTable('game_managers',{
  gameId:text('game_id').notNull().references(()=>games.id,{onDelete:'cascade'}),
  sessionHash:text('session_hash').notNull(),
  createdAt:integer('created_at').notNull(),
},t=>[primaryKey({columns:[t.gameId,t.sessionHash]}),index('managers_session').on(t.sessionHash)]);
