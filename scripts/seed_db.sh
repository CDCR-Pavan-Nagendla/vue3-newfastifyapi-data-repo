#!/bin/bash
source .env
export PGPASSWORD=$POSTGRES_PASSWORD
psql -U $POSTGRES_USER -h $POSTGRES_SVR -p $POSTGRES_PORT -d $POSTGRES_DB -q -v ON_ERROR_STOP=1 < ./db/seed.sql
if [ $? -eq 0 ]; then
  echo "Successfully seeded the database..."
else
  echo "Error seeding the database."
  exit 1
fi


