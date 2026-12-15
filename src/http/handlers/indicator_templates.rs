use std::collections::{HashMap, HashSet};

use laravel::auth::Authenticated;
use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::models::{Indicator, IndicatorAspect, IndicatorTemplate, User};
use crate::support::access::owner_scope;

pub async fn store(user: Authenticated<User>) -> laravel::Result<Redirect> {
    let template = create!(IndicatorTemplate {
        user_id: user.id,
        name: "Template baru",
    })
    .await?;

    Ok(Redirect::to("/penilaian")
        .with_query([("template", template.id)])
        .with("status", "Template baru dibuat. Tambahkan aspek dan indikator."))
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateTemplate {
    #[validate(
        required.message("Isi nama template."),
        max_length(100).message("Nama template maksimal 100 karakter.")
    )]
    name: String,
    #[validate(max_items(30).message("Maksimal 30 aspek dalam satu template."))]
    aspects: Vec<TemplateAspectInput>,
}

#[laravel::input]
pub struct TemplateAspectInput {
    id: Option<i64>,
    #[validate(
        required.message("Nama aspek tidak boleh kosong."),
        max_length(255).message("Nama aspek maksimal 255 karakter.")
    )]
    name: String,
    #[validate(max_items(100).message("Maksimal 100 indikator per aspek."))]
    indicators: Vec<TemplateIndicatorInput>,
}

#[laravel::input]
pub struct TemplateIndicatorInput {
    id: Option<i64>,
    #[validate(
        required.message("Nama indikator tidak boleh kosong."),
        max_length(500).message("Nama indikator maksimal 500 karakter.")
    )]
    name: String,
}

pub async fn update(
    user: Authenticated<User>,
    indicator_template: IndicatorTemplate,
    Valid(form): Valid<UpdateTemplate>,
) -> laravel::Result<Redirect> {
    let mut query = IndicatorTemplate::query();
    if let Some(owner) = owner_scope(&user) {
        query = query.filter(IndicatorTemplate::user_id.eq(owner));
    }
    let mut template = query.find_or_fail(indicator_template.id).await?;

    let existing_aspects = IndicatorAspect::query()
        .filter(IndicatorAspect::template_id.eq(template.id))
        .get()
        .await?;
    let aspect_ids = existing_aspects.iter().map(|aspect| aspect.id).collect::<Vec<_>>();

    let existing_indicators = if aspect_ids.is_empty() {
        Vec::new()
    } else {
        Indicator::query()
            .filter(Indicator::aspect_id.is_in(&aspect_ids))
            .get()
            .await?
    };

    let known_aspects = existing_aspects.iter().map(|aspect| aspect.id).collect::<HashSet<_>>();
    let known_indicators = existing_indicators
        .iter()
        .map(|indicator| indicator.id)
        .collect::<HashSet<_>>();

    let mut errors = InvalidInput::new();
    let mut seen_aspects = HashSet::new();
    let mut seen_indicators = HashSet::new();

    for (aspect_index, aspect) in form.aspects.iter().enumerate() {
        if let Some(id) = aspect.id
            && (!known_aspects.contains(&id) || !seen_aspects.insert(id))
        {
            errors.add(format!("aspects.{aspect_index}.name"), "Aspek tidak ditemukan.");
        }

        for (indicator_index, indicator) in aspect.indicators.iter().enumerate() {
            if let Some(id) = indicator.id
                && (!known_indicators.contains(&id) || !seen_indicators.insert(id))
            {
                errors.add(
                    format!("aspects.{aspect_index}.indicators.{indicator_index}.name"),
                    "Indikator tidak ditemukan.",
                );
            }
        }
    }

    if !errors.is_empty() {
        return Err(errors.into());
    }

    let template_name = form.name.trim().to_owned();

    db::transaction(async |_| {
        update!(template {
            name: template_name.clone()
        })
        .await?;

        let mut aspects_by_id = existing_aspects
            .into_iter()
            .map(|aspect| (aspect.id, aspect))
            .collect::<HashMap<_, _>>();
        let mut indicators_by_id = existing_indicators
            .into_iter()
            .map(|indicator| (indicator.id, indicator))
            .collect::<HashMap<_, _>>();

        for (position, aspect_input) in form.aspects.into_iter().enumerate() {
            let name = aspect_input.name.trim().to_owned();

            let aspect = match aspect_input.id {
                Some(id) => {
                    let mut aspect = aspects_by_id.remove(&id).expect("the aspect was checked above");
                    update!(aspect {
                        name: name.clone(),
                        position: position as i32
                    })
                    .await?;
                    aspect
                }
                None => template.aspects().create().name(name).position(position as i32).await?,
            };

            for (indicator_position, indicator_input) in aspect_input.indicators.into_iter().enumerate() {
                let name = indicator_input.name.trim().to_owned();

                match indicator_input.id {
                    Some(id) => {
                        let mut indicator = indicators_by_id.remove(&id).expect("the indicator was checked above");
                        update!(indicator {
                            aspect_id: aspect.id,
                            name: name,
                            position: indicator_position as i32,
                        })
                        .await?;
                    }
                    None => {
                        aspect
                            .indicators()
                            .create()
                            .name(name)
                            .position(indicator_position as i32)
                            .await?;
                    }
                }
            }
        }

        for indicator in indicators_by_id.into_values() {
            indicator.delete().await?;
        }
        for aspect in aspects_by_id.into_values() {
            aspect.delete().await?;
        }

        Ok(())
    })
    .await?;

    Ok(Redirect::to("/penilaian")
        .with_query([("template", template.id)])
        .with("status", "Indikator disimpan."))
}
