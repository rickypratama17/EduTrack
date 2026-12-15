use app::models::{
    AcademicYear, Assessment, Grade, Indicator, IndicatorAspect, IndicatorTemplate, Role, Semester, Student, User,
};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn teacher(email: &str) -> User {
    create!(User {
        name: "Guru",
        email: email,
        password: "secret-password",
        role: Role::User,
    })
    .await
    .expect("the teacher should be created")
}

async fn admin(email: &str) -> User {
    create!(User {
        name: "Admin",
        email: email,
        password: "secret-password",
        role: Role::Admin,
    })
    .await
    .expect("the admin should be created")
}

async fn student(year: &AcademicYear, owner: &User, name: &str) -> laravel::Result<Student> {
    create!(Student {
        academic_year: year,
        user_id: Some(owner.id),
        name: name,
    })
    .await
}

async fn template(owner: &User, name: &str) -> laravel::Result<IndicatorTemplate> {
    create!(IndicatorTemplate {
        user_id: owner.id,
        name: name,
    })
    .await
}

async fn aspect(template: &IndicatorTemplate, name: &str) -> laravel::Result<IndicatorAspect> {
    template.aspects().create().name(name).position(0).await
}

async fn indicator(aspect: &IndicatorAspect, name: &str) -> laravel::Result<Indicator> {
    aspect.indicators().create().name(name).position(0).await
}

#[laravel::test]
async fn guests_are_redirected_from_the_assessment_page(app: Application) {
    app.get("/penilaian").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_assessment_page_starts_with_a_starter_template(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;

    app.get("/penilaian")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("assessments/Index")
        .equals("selectedTemplate.name", "Nilai Agama dan Budi Pekerti")
        .equals(
            "selectedTemplate.aspects.0.indicators.0.name",
            "Murid mempercayai adanya Tuhan Yang Maha Esa melalui Ciptaan-Nya",
        );

    app.assert_database_count("indicator_templates", 1).await;
    app.assert_database_count("indicator_aspects", 1).await;
    app.assert_database_count("indicators", 12).await;

    Ok(())
}

#[laravel::test]
async fn teachers_can_save_scores_for_a_student(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;
    let template = template(&user, "Rapor").await?;
    let aspect = aspect(&template, "Agama").await?;
    let indicator = indicator(&aspect, "Berdoa").await?;

    app.put(format!("/penilaian/{}", student.id))
        .acting_as(&user)
        .json(json!({
            "templateId": template.id,
            "entries": [
                { "indicatorId": indicator.id, "semester": "one", "value": "BSH" },
                { "indicatorId": indicator.id, "semester": "two", "value": "BSB" }
            ]
        }))
        .await
        .assert_redirect_contains("/penilaian");

    app.assert_database_count("assessments", 2).await;
    app.assert_database_has(
        "assessments",
        json!({
            "student_id": student.id,
            "indicator_id": indicator.id,
            "semester": "one",
            "value": "BSH"
        }),
    )
    .await;

    app.get(format!("/penilaian?student={}&template={}", student.id, template.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("assessments/Index")
        .equals("selectedTemplate.aspects.0.indicators.0.semesterOne", "BSH")
        .equals("selectedTemplate.aspects.0.indicators.0.semesterTwo", "BSB");

    Ok(())
}

#[laravel::test]
async fn saving_scores_again_replaces_the_previous_values(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;
    let template = template(&user, "Rapor").await?;
    let aspect = aspect(&template, "Agama").await?;
    let indicator = indicator(&aspect, "Berdoa").await?;

    app.put(format!("/penilaian/{}", student.id))
        .acting_as(&user)
        .json(json!({
            "templateId": template.id,
            "entries": [
                { "indicatorId": indicator.id, "semester": "one", "value": "BSH" },
                { "indicatorId": indicator.id, "semester": "two", "value": "BSB" }
            ]
        }))
        .await
        .assert_redirect();

    app.put(format!("/penilaian/{}", student.id))
        .acting_as(&user)
        .json(json!({
            "templateId": template.id,
            "entries": [
                { "indicatorId": indicator.id, "semester": "one", "value": "MB" }
            ]
        }))
        .await
        .assert_redirect();

    app.assert_database_count("assessments", 1).await;
    app.assert_database_has("assessments", json!({ "semester": "one", "value": "MB" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn teachers_cannot_see_or_change_another_teachers_assessments(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &first, "Ani Lestari").await?;
    let budi = student(&year, &second, "Budi Santoso").await?;
    let template = template(&first, "Rapor Pertama").await?;
    let aspect = aspect(&template, "Agama").await?;
    let indicator = indicator(&aspect, "Berdoa").await?;

    app.get("/penilaian")
        .acting_as(&second)
        .await
        .assert_inertia()
        .component("assessments/Index")
        .equals("selectedTemplate.name", "Nilai Agama dan Budi Pekerti");

    app.put(format!("/penilaian/{}", ani.id))
        .acting_as(&second)
        .json(json!({ "templateId": template.id, "entries": [] }))
        .await
        .assert_not_found();

    app.put(format!("/penilaian/{}", budi.id))
        .acting_as(&second)
        .json(json!({
            "templateId": template.id,
            "entries": [
                { "indicatorId": indicator.id, "semester": "one", "value": "BSH" }
            ]
        }))
        .await
        .assert_not_found();

    app.put(format!("/penilaian/templates/{}", template.id))
        .acting_as(&second)
        .json(json!({ "name": "Diambil alih", "aspects": [] }))
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn admins_see_every_teachers_assessment_data(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let admin = admin("admin@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    student(&year, &first, "Ani Lestari").await?;
    student(&year, &second, "Budi Santoso").await?;
    template(&first, "Rapor A").await?;
    template(&second, "Rapor B").await?;

    app.get("/penilaian")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("assessments/Index")
        .equals("students.0.name", "Ani Lestari")
        .equals("students.1.name", "Budi Santoso")
        .equals("templates.0.name", "Rapor A")
        .equals("templates.1.name", "Rapor B");

    Ok(())
}

#[laravel::test]
async fn teachers_can_create_a_blank_template(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;

    app.get("/penilaian").acting_as(&user).await.assert_inertia();
    app.assert_database_count("indicator_templates", 1).await;

    app.post("/penilaian/templates")
        .acting_as(&user)
        .await
        .assert_redirect_contains("template=");

    app.assert_database_count("indicator_templates", 2).await;
    app.assert_database_has(
        "indicator_templates",
        json!({ "name": "Template baru", "user_id": user.id }),
    )
    .await;

    let blank = IndicatorTemplate::query()
        .filter(IndicatorTemplate::name.eq("Template baru"))
        .first()
        .await?
        .expect("the blank template should exist");

    app.get(format!("/penilaian?template={}", blank.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("selectedTemplate.name", "Template baru")
        .equals("selectedTemplate.aspects", json!([]));

    Ok(())
}

#[laravel::test]
async fn teachers_can_edit_indicators_without_losing_existing_scores(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;
    let template = template(&user, "Rapor").await?;
    let aspect = aspect(&template, "Agama").await?;
    let kept = indicator(&aspect, "Berdoa").await?;
    let removed = indicator(&aspect, "Menyanyi").await?;

    create!(Assessment {
        student_id: student.id,
        indicator_id: kept.id,
        semester: Semester::One,
        value: Grade::Bsh,
    })
    .await?;

    app.put(format!("/penilaian/templates/{}", template.id))
        .acting_as(&user)
        .json(json!({
            "name": "Rapor Baru",
            "aspects": [{
                "id": aspect.id,
                "name": "Agama Diubah",
                "indicators": [
                    { "id": kept.id, "name": "Berdoa Diubah" },
                    { "id": null, "name": "Indikator Baru" }
                ]
            }]
        }))
        .await
        .assert_redirect_contains("template=");

    app.assert_database_has(
        "indicator_templates",
        json!({ "id": template.id, "name": "Rapor Baru" }),
    )
    .await;
    app.assert_database_has("indicator_aspects", json!({ "id": aspect.id, "name": "Agama Diubah" }))
        .await;
    app.assert_database_has("indicators", json!({ "id": kept.id, "name": "Berdoa Diubah" }))
        .await;
    app.assert_database_missing("indicators", json!({ "id": removed.id }))
        .await;
    app.assert_database_count("indicators", 2).await;
    app.assert_database_count("assessments", 1).await;

    Ok(())
}

#[laravel::test]
async fn indicator_names_are_required_when_saving_a_template(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let template = template(&user, "Rapor").await?;

    app.put(format!("/penilaian/templates/{}", template.id))
        .acting_as(&user)
        .json(json!({
            "name": "Rapor",
            "aspects": [{ "id": null, "name": "", "indicators": [] }]
        }))
        .await
        .assert_invalid(&["aspects.0.name"]);

    app.assert_database_count("indicator_aspects", 0).await;

    Ok(())
}

#[laravel::test]
async fn duplicate_score_entries_are_rejected(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;
    let template = template(&user, "Rapor").await?;
    let aspect = aspect(&template, "Agama").await?;
    let indicator = indicator(&aspect, "Berdoa").await?;

    app.put(format!("/penilaian/{}", student.id))
        .acting_as(&user)
        .json(json!({
            "templateId": template.id,
            "entries": [
                { "indicatorId": indicator.id, "semester": "one", "value": "BSH" },
                { "indicatorId": indicator.id, "semester": "one", "value": "MB" }
            ]
        }))
        .await
        .assert_invalid(&["entries"]);

    app.assert_database_count("assessments", 0).await;

    Ok(())
}

#[laravel::test]
async fn scores_must_belong_to_the_selected_template(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;
    let rapor = template(&user, "Rapor").await?;
    let other_template = template(&user, "Rapor Lain").await?;
    let other_aspect = aspect(&other_template, "Lain").await?;
    let other_indicator = indicator(&other_aspect, "Lain").await?;

    app.put(format!("/penilaian/{}", student.id))
        .acting_as(&user)
        .json(json!({
            "templateId": rapor.id,
            "entries": [
                { "indicatorId": other_indicator.id, "semester": "one", "value": "BSH" }
            ]
        }))
        .await
        .assert_invalid(&["entries"]);

    app.assert_database_count("assessments", 0).await;

    Ok(())
}
