import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1767868547279 implements MigrationInterface {
    name = 'InitialMigration1767868547279'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`firstName\` varchar(100) NOT NULL, \`lastName\` varchar(100) NOT NULL, \`birthday\` date NOT NULL, \`timezone\` varchar(100) NOT NULL, \`email\` varchar(255) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`message_queue\` (\`id\` varchar(36) NOT NULL, \`userId\` varchar(255) NOT NULL, \`messageType\` enum ('birthday', 'anniversary') NOT NULL DEFAULT 'birthday', \`message\` text NOT NULL, \`scheduledAt\` datetime NOT NULL, \`status\` enum ('pending', 'sent', 'failed', 'expired') NOT NULL DEFAULT 'pending', \`retryCount\` int NOT NULL DEFAULT '0', \`errorMessage\` text NULL, \`sentAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`message_queue\` ADD CONSTRAINT \`FK_fbaca288aa01b46ed60810dd689\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`message_queue\` DROP FOREIGN KEY \`FK_fbaca288aa01b46ed60810dd689\``);
        await queryRunner.query(`DROP TABLE \`message_queue\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
    }

}
