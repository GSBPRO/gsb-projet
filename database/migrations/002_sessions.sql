-- À lancer une fois dans la base de l'application avec le compte d'installation.
USE gsb;
-- Cette version change avec les droits ou le mot de passe, même si une connexion est en cours.
ALTER TABLE UTILISATEUR ADD COLUMN version_session INT UNSIGNED NOT NULL DEFAULT 1;

CREATE TABLE SESSION_UTILISATEUR (
    empreinte BINARY(32) PRIMARY KEY,
    id_utilisateur BIGINT UNSIGNED NOT NULL,
    expiration DATETIME(3) NOT NULL,
    donnees JSON NOT NULL,
    INDEX idx_session_expiration (expiration),
    CONSTRAINT fk_session_utilisateur FOREIGN KEY (id_utilisateur)
        REFERENCES UTILISATEUR (id_utilisateur) ON DELETE CASCADE
) ENGINE = InnoDB;
