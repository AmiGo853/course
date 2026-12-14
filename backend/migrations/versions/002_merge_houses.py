from alembic import op

revision = "002"
down_revision = "001"


def upgrade():
    op.execute(
        """
        UPDATE listings
        SET title = 'Дом у лесной тропы',
            description = replace(description, 'Деревянный домик', 'Деревянный дом')
        WHERE kind = 'Домик'
          AND city = 'Архыз' AND address = 'Лесная улица, 8'
          AND owner_id = (SELECT id FROM users WHERE email = 'host@example.com')
          AND title = 'Домик у лесной тропы'
          AND description = 'Деревянный домик у опушки. В гостиной можно разжечь камин, а с крыльца начинается тропа для утренних прогулок.'
        """
    )
    op.execute("UPDATE listings SET kind = 'Дом' WHERE kind = 'Домик'")


def downgrade():
    pass
