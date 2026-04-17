-- AlterTable: add encryptedKey column to agent_api_keys
ALTER TABLE "agent_api_keys" ADD COLUMN "encryptedKey" TEXT;
