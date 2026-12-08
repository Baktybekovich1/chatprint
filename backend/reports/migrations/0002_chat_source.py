from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('reports', '0001_initial'),
    ]

    operations = [
        migrations.RemoveConstraint(model_name='chat', name='uniq_owner_chat'),
        migrations.AddField(
            model_name='chat',
            name='source',
            field=models.CharField(default='telegram', max_length=16),
        ),
        migrations.AddConstraint(
            model_name='chat',
            constraint=models.UniqueConstraint(fields=('owner', 'source', 'tg_chat_id'), name='uniq_owner_chat'),
        ),
    ]
