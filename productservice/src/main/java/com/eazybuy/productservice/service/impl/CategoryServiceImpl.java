package com.eazybuy.productservice.service.impl;

import com.eazybuy.productservice.dto.CategoryRequest;
import com.eazybuy.productservice.dto.CategoryResponse;
import com.eazybuy.productservice.entity.Category;
import com.eazybuy.productservice.exception.CategoryNotFoundException;
import com.eazybuy.productservice.repository.CategoryRepository;
import com.eazybuy.productservice.service.CategoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll() {
        return categoryRepository.findAll().stream()
                .map(CategoryResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryResponse findById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));
        return CategoryResponse.fromEntity(category);
    }

    @Override
    public CategoryResponse create(CategoryRequest request) {
        log.debug("Creating category: {}", request.getName());

        Category category = Category.builder()
                .name(request.getName())
                .code(request.getCode())
                .description(request.getDescription())
                .build();

        category = categoryRepository.save(category);
        log.info("Category created: id={}, name={}", category.getId(), category.getName());
        return CategoryResponse.fromEntity(category);
    }

    @Override
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));

        category.setName(request.getName());
        category.setCode(request.getCode());
        category.setDescription(request.getDescription());

        category = categoryRepository.save(category);
        log.info("Category updated: id={}", category.getId());
        return CategoryResponse.fromEntity(category);
    }

    @Override
    public void delete(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new CategoryNotFoundException(id);
        }
        categoryRepository.deleteById(id);
        log.info("Category deleted: id={}", id);
    }
}
